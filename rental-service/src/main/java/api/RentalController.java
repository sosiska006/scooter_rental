package api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@RestController
public class RentalController {

    private final RentalRepository repository;
    private final RestClient restClient;
    private final String scooterServiceUrl;
    private final String paymentServiceUrl;

    public RentalController(
            RentalRepository repository,
            RestClient.Builder restClientBuilder,
            @Value("${services.scooter.url:http://localhost:8081}") String scooterServiceUrl,
            @Value("${services.payment.url:http://localhost:8083}") String paymentServiceUrl) {
        this.repository = repository;
        this.restClient = restClientBuilder.build();
        this.scooterServiceUrl = scooterServiceUrl;
        this.paymentServiceUrl = paymentServiceUrl;
    }

    @GetMapping("/health")
    public String health() {
        return "rental-service is healthy";
    }

    @GetMapping("/rentals")
    public List<Rental> getAll() {
        return repository.findAll();
    }

    @GetMapping("/rentals/{id}")
    public ResponseEntity<Rental> getOne(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/rentals")
    public ResponseEntity<?> startRental(@RequestBody RentalRequest request) {
        if (request.scooterId() == null || request.customerName() == null
                || request.customerName().isBlank()) {
            return ResponseEntity.badRequest().body("scooterId and customerName are required");
        }

        ScooterInfo scooter;
        try {
            scooter = restClient.get()
                    .uri(scooterServiceUrl + "/scooters/" + request.scooterId())
                    .retrieve()
                    .body(ScooterInfo.class);

            if (scooter == null) {
                return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                        .body("Scooter service returned an empty response");
            }

            restClient.post()
                    .uri(scooterServiceUrl + "/internal/scooters/" + request.scooterId() + "/reserve")
                    .retrieve()
                    .toBodilessEntity();

        } catch (RestClientException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Cannot reserve scooter. Check its ID and availability.");
        }

        Rental rental = new Rental();
        rental.setScooterId(scooter.id());
        rental.setCustomerName(request.customerName().trim());
        rental.setPricePerMinute(BigDecimal.valueOf(scooter.pricePerMinute()));
        rental.setStartedAt(LocalDateTime.now());
        rental.setStatus("ACTIVE");

        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(rental));
        } catch (RuntimeException exception) {
            releaseScooter(request.scooterId());
            throw exception;
        }
    }

    @PostMapping("/rentals/{id}/finish")
    public ResponseEntity<?> finishRental(@PathVariable Long id) {
        Rental rental = repository.findById(id).orElse(null);

        if (rental == null) {
            return ResponseEntity.notFound().build();
        }
        if (!"ACTIVE".equals(rental.getStatus())) {
            return ResponseEntity.badRequest().body("Rental is not active");
        }

        LocalDateTime finishedAt = LocalDateTime.now();
        long elapsedSeconds = Math.max(0,
                Duration.between(rental.getStartedAt(), finishedAt).getSeconds());
        int minutes = (int) Math.max(1, (elapsedSeconds + 59) / 60);
        BigDecimal total = rental.getPricePerMinute()
                .multiply(BigDecimal.valueOf(minutes))
                .setScale(2, RoundingMode.HALF_UP);

        try {
            restClient.post()
                    .uri(paymentServiceUrl + "/payments")
                    .body(new PaymentRequest(rental.getId(), total))
                    .retrieve()
                    .toBodilessEntity();

            restClient.post()
                    .uri(scooterServiceUrl + "/internal/scooters/" + rental.getScooterId() + "/release")
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body("Could not complete payment or release scooter. Check service logs.");
        }

        rental.setFinishedAt(finishedAt);
        rental.setDurationMinutes(minutes);
        rental.setTotalPrice(total);
        rental.setStatus("FINISHED");

        return ResponseEntity.ok(repository.save(rental));
    }

    private void releaseScooter(Long scooterId) {
        try {
            restClient.post()
                    .uri(scooterServiceUrl + "/internal/scooters/" + scooterId + "/release")
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ignored) {
            // The original persistence error is more useful to the caller.
        }
    }

    public record RentalRequest(Long scooterId, String customerName) {}
    public record ScooterInfo(Long id, String model, int batteryLevel,
                              String status, double pricePerMinute) {}
    public record PaymentRequest(Long rentalId, BigDecimal amount) {}
}
