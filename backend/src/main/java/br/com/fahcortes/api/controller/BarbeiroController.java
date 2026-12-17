package br.com.fahcortes.api.controller;

import br.com.fahcortes.api.dto.BarbeiroRequestDTO;
import br.com.fahcortes.api.dto.BarbeiroResponseDTO;
import br.com.fahcortes.api.service.BarbeiroService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/barbeiros")
@Tag(name = "Barbeiros", description = "Equipe da barbearia e curtidas")
public class BarbeiroController {

    @Autowired
    private BarbeiroService barbeiroService;

    @GetMapping
    @Operation(summary = "Lista os barbeiros ativos")
    public List<BarbeiroResponseDTO> listar() {
        return barbeiroService.listar();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Busca um barbeiro pelo id")
    public BarbeiroResponseDTO buscarPorId(@PathVariable Long id) {
        return barbeiroService.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra um barbeiro (ADMIN)")
    public ResponseEntity<BarbeiroResponseDTO> criar(@Valid @RequestBody BarbeiroRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(barbeiroService.criar(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza um barbeiro (ADMIN)")
    public BarbeiroResponseDTO atualizar(@PathVariable Long id, @Valid @RequestBody BarbeiroRequestDTO dto) {
        return barbeiroService.atualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Remove (desativa) um barbeiro (ADMIN)")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        barbeiroService.remover(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/curtir")
    @Operation(summary = "Curte um barbeiro (uma curtida por usuário)")
    public BarbeiroResponseDTO curtir(@PathVariable Long id) {
        return barbeiroService.curtir(id);
    }

    @DeleteMapping("/{id}/curtir")
    @Operation(summary = "Remove a curtida de um barbeiro")
    public BarbeiroResponseDTO descurtir(@PathVariable Long id) {
        return barbeiroService.descurtir(id);
    }
}
