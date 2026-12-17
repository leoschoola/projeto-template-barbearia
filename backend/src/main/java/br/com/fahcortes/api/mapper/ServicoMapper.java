package br.com.fahcortes.api.mapper;

import br.com.fahcortes.api.dto.ServicoRequestDTO;
import br.com.fahcortes.api.dto.ServicoResponseDTO;
import br.com.fahcortes.api.model.Servico;
import org.springframework.stereotype.Component;

@Component
public class ServicoMapper {

    public Servico toEntity(ServicoRequestDTO dto) {
        return new Servico(dto.descricao(), dto.tempo(), dto.valor());
    }

    public ServicoResponseDTO toResponseDTO(Servico servico) {
        return new ServicoResponseDTO(servico.getId(), servico.getDescricao(), servico.getTempo(), servico.getValor());
    }

    public void atualizarEntity(Servico servico, ServicoRequestDTO dto) {
        servico.setDescricao(dto.descricao());
        servico.setTempo(dto.tempo());
        servico.setValor(dto.valor());
    }
}
