package br.com.fahcortes.api.mapper;

import br.com.fahcortes.api.dto.UnidadeRequestDTO;
import br.com.fahcortes.api.dto.UnidadeResponseDTO;
import br.com.fahcortes.api.model.Unidade;
import org.springframework.stereotype.Component;

@Component
public class UnidadeMapper {

    public Unidade toEntity(UnidadeRequestDTO dto) {
        Unidade unidade = new Unidade();
        atualizarEntity(unidade, dto);
        return unidade;
    }

    public UnidadeResponseDTO toResponseDTO(Unidade unidade) {
        return new UnidadeResponseDTO(
                unidade.getId(),
                unidade.getNome(),
                unidade.getEndereco(),
                unidade.getTelefone(),
                unidade.getHorarioFuncionamento()
        );
    }

    public void atualizarEntity(Unidade unidade, UnidadeRequestDTO dto) {
        unidade.setNome(dto.nome());
        unidade.setEndereco(dto.endereco());
        unidade.setTelefone(dto.telefone());
        unidade.setHorarioFuncionamento(dto.horarioFuncionamento());
    }
}
