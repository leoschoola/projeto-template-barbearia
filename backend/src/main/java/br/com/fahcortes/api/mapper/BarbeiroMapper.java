package br.com.fahcortes.api.mapper;

import br.com.fahcortes.api.dto.BarbeiroRequestDTO;
import br.com.fahcortes.api.dto.BarbeiroResponseDTO;
import br.com.fahcortes.api.model.Barbeiro;
import org.springframework.stereotype.Component;

@Component
public class BarbeiroMapper {

    public Barbeiro toEntity(BarbeiroRequestDTO dto) {
        return new Barbeiro(dto.nome(), dto.especialidade(), dto.experiencia(), dto.fotoUrl());
    }

    /** @param usuarioId pessoa autenticada (ou null), usada para preencher curtidoPorMim */
    public BarbeiroResponseDTO toResponseDTO(Barbeiro barbeiro, Long usuarioId) {
        return new BarbeiroResponseDTO(
                barbeiro.getId(),
                barbeiro.getNome(),
                barbeiro.getEspecialidade(),
                barbeiro.getExperiencia(),
                barbeiro.getFotoUrl(),
                barbeiro.getCurtidas().size(),
                barbeiro.foiCurtidoPor(usuarioId)
        );
    }

    public void atualizarEntity(Barbeiro barbeiro, BarbeiroRequestDTO dto) {
        barbeiro.setNome(dto.nome());
        barbeiro.setEspecialidade(dto.especialidade());
        barbeiro.setExperiencia(dto.experiencia());
        barbeiro.setFotoUrl(dto.fotoUrl());
    }
}
