package br.com.fahcortes.api.controller;

import br.com.fahcortes.api.dto.UnidadeRequestDTO;
import br.com.fahcortes.api.dto.UnidadeResponseDTO;
import br.com.fahcortes.api.service.UnidadeService;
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
@RequestMapping("/unidades")
@Tag(name = "Unidades", description = "Endereços da barbearia")
public class UnidadeController {

    @Autowired
    private UnidadeService unidadeService;

    @GetMapping
    @Operation(summary = "Lista as unidades")
    public List<UnidadeResponseDTO> listar() {
        return unidadeService.listar();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Busca uma unidade pelo id")
    public UnidadeResponseDTO buscarPorId(@PathVariable Long id) {
        return unidadeService.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra uma unidade (ADMIN)")
    public ResponseEntity<UnidadeResponseDTO> criar(@Valid @RequestBody UnidadeRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(unidadeService.criar(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza uma unidade (ADMIN)")
    public UnidadeResponseDTO atualizar(@PathVariable Long id, @Valid @RequestBody UnidadeRequestDTO dto) {
        return unidadeService.atualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Remove uma unidade sem agendamentos (ADMIN)")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        unidadeService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
