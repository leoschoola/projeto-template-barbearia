package br.com.fahcortes.api.controller;

import br.com.fahcortes.api.dto.ServicoRequestDTO;
import br.com.fahcortes.api.dto.ServicoResponseDTO;
import br.com.fahcortes.api.service.ServicoService;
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
@RequestMapping("/servicos")
@Tag(name = "Serviços", description = "Serviços oferecidos (corte, barba...)")
public class ServicoController {

    @Autowired
    private ServicoService servicoService;

    @GetMapping
    @Operation(summary = "Lista os serviços, do mais barato ao mais caro")
    public List<ServicoResponseDTO> listar() {
        return servicoService.listar();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Busca um serviço pelo id")
    public ServicoResponseDTO buscarPorId(@PathVariable Long id) {
        return servicoService.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra um serviço (ADMIN)")
    public ResponseEntity<ServicoResponseDTO> criar(@Valid @RequestBody ServicoRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(servicoService.criar(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza um serviço (ADMIN)")
    public ServicoResponseDTO atualizar(@PathVariable Long id, @Valid @RequestBody ServicoRequestDTO dto) {
        return servicoService.atualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Remove um serviço sem agendamentos (ADMIN)")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        servicoService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
