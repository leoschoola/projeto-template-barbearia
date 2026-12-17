package br.com.fahcortes.api.mapper;

import br.com.fahcortes.api.dto.AgendamentoResponseDTO;
import br.com.fahcortes.api.dto.ResumoDTO;
import br.com.fahcortes.api.model.Agendamento;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class AgendamentoMapper {

    @Autowired
    private ServicoMapper servicoMapper;

    public AgendamentoResponseDTO toResponseDTO(Agendamento agendamento) {
        return new AgendamentoResponseDTO(
                agendamento.getId(),
                new ResumoDTO(agendamento.getCliente().getId(), agendamento.getCliente().getNome()),
                new ResumoDTO(agendamento.getBarbeiro().getId(), agendamento.getBarbeiro().getNome()),
                servicoMapper.toResponseDTO(agendamento.getServico()),
                agendamento.getUnidade() != null
                        ? new ResumoDTO(agendamento.getUnidade().getId(), agendamento.getUnidade().getNome())
                        : null,
                agendamento.getDataHora(),
                agendamento.getStatus(),
                agendamento.getObservacoes(),
                agendamento.getCriadoEm()
        );
    }
}
