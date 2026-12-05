package api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class ScooterController {

    private final ScooterRepository repository;

    public ScooterController(ScooterRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/health")
    public String health() {
        return "scooter-service is healthy";
    }

    @GetMapping("/scooters")
    public List<Scooter> getAll() {
        return repository.findAll();
    }

    @GetMapping("/scooters/{id}")
    public ResponseEntity<Scooter> getOne(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/scooters")
    @ResponseStatus(HttpStatus.CREATED)
    public Scooter create(@RequestBody Scooter scooter) {
        scooter.setId(null);
        if (scooter.getStatus() == null || scooter.getStatus().isBlank()) {
            scooter.setStatus("AVAILABLE");
        }
        return repository.save(scooter);
    }

    @PutMapping("/scooters/{id}")
    public ResponseEntity<Scooter> update(@PathVariable Long id, @RequestBody Scooter scooter) {
        if (!repository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        scooter.setId(id);
        return ResponseEntity.ok(repository.save(scooter));
    }

    @DeleteMapping("/scooters/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Internal endpoint used by rental-service to reserve a scooter.
    @PostMapping("/internal/scooters/{id}/reserve")
    public ResponseEntity<Scooter> reserve(@PathVariable Long id) {
        return repository.findById(id).map(scooter -> {
            if (!"AVAILABLE".equals(scooter.getStatus())) {
                return ResponseEntity.status(HttpStatus.CONFLICT).<Scooter>build();
            }
            scooter.setStatus("RENTED");
            return ResponseEntity.ok(repository.save(scooter));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Internal endpoint used by rental-service when a rental is finished.
    @PostMapping("/internal/scooters/{id}/release")
    public ResponseEntity<Scooter> release(@PathVariable Long id) {
        return repository.findById(id).map(scooter -> {
            scooter.setStatus("AVAILABLE");
            return ResponseEntity.ok(repository.save(scooter));
        }).orElse(ResponseEntity.notFound().build());
    }
}
