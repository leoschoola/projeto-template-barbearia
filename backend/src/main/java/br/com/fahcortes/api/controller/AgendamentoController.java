package br.com.fahcortes.api.controller;

import br.com.fahcortes.api.dto.AgendamentoRequestDTO;
import br.com.fahcortes.api.dto.AgendamentoResponseDTO;
import br.com.fahcortes.api.model.StatusAgendamento;
import br.com.fahcortes.api.service.AgendamentoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/agendamentos")
@Tag(name = "Agendamentos", description = "Agendamento de horários com os barbeiros")
public class AgendamentoController {

    @Autowired
    private AgendamentoService agendamentoService;

    @PostMapping
    @Operation(summary = "Cria um agendamento para a pessoa autenticada")
    public ResponseEntity<AgendamentoResponseDTO> criar(@Valid @RequestBody AgendamentoRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(agendamentoService.criar(dto));
    }

    @GetMapping("/me")
    @Operation(summary = "Lista os agendamentos da pessoa autenticada")
    public List<AgendamentoResponseDTO> listarMeus() {
        return agendamentoService.listarMeus();
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'BARBEIRO')")
    @Operation(summary = "Agenda da barbearia: ADMIN vê todos, BARBEIRO vê os seus. Filtros opcionais por status e data")
    public List<AgendamentoResponseDTO> listarAgenda(
            @RequestParam(required = false) StatusAgendamento status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
        return agendamentoService.listarAgenda(status, data);
    }

    @GetMapping("/horarios-ocupados")
    @Operation(summary = "Horários (HH:mm) já reservados de um barbeiro em uma data. Público, sem dados pessoais")
    public List<String> horariosOcupados(
            @RequestParam Long barbeiroId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
        return agendamentoService.horariosOcupados(barbeiroId, data);
    }

    @PatchMapping("/{id}/cancelar")
    @Operation(summary = "Cancela um agendamento (cliente dono, barbeiro do agendamento ou ADMIN)")
    public AgendamentoResponseDTO cancelar(@PathVariable Long id) {
        return agendamentoService.cancelar(id);
    }

    @PatchMapping("/{id}/concluir")
    @PreAuthorize("hasAnyRole('ADMIN', 'BARBEIRO')")
    @Operation(summary = "Marca um agendamento como concluído (barbeiro do agendamento ou ADMIN)")
    public AgendamentoResponseDTO concluir(@PathVariable Long id) {
        return agendamentoService.concluir(id);
    }
}
