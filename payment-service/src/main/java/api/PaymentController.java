package api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class PaymentController {

    private final PaymentRepository repository;

    public PaymentController(PaymentRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/health")
    public String health() {
        return "payment-service is healthy";
    }

    @GetMapping("/payments")
    public List<Payment> getAll() {
        return repository.findAll();
    }

    @PostMapping("/payments")
    public ResponseEntity<?> create(@RequestBody PaymentRequest request) {
        if (request.rentalId() == null || request.amount() == null
                || request.amount().signum() <= 0) {
            return ResponseEntity.badRequest()
                    .body("rentalId and a positive amount are required");
        }

        Payment payment = new Payment();
        payment.setRentalId(request.rentalId());
        payment.setAmount(request.amount());
        payment.setStatus("PAID"); // учебная имитация оплаты, без реального списания денег

        return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(payment));
    }

    public record PaymentRequest(Long rentalId, java.math.BigDecimal amount) {}
}
