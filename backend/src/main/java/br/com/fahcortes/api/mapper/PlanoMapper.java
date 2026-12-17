package br.com.fahcortes.api.mapper;

import br.com.fahcortes.api.dto.PlanoRequestDTO;
import br.com.fahcortes.api.dto.PlanoResponseDTO;
import br.com.fahcortes.api.model.Plano;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class PlanoMapper {

    public Plano toEntity(PlanoRequestDTO dto) {
        Plano plano = new Plano();
        atualizarEntity(plano, dto);
        return plano;
    }

    public PlanoResponseDTO toResponseDTO(Plano plano) {
        return new PlanoResponseDTO(
                plano.getId(),
                plano.getNome(),
                plano.getSubtitulo(),
                plano.getPreco(),
                plano.getIcone(),
                List.copyOf(plano.getBeneficios())
        );
    }

    public void atualizarEntity(Plano plano, PlanoRequestDTO dto) {
        plano.setNome(dto.nome());
        plano.setSubtitulo(dto.subtitulo());
        plano.setPreco(dto.preco());
        plano.setIcone(dto.icone());
        // Mantém a mesma coleção gerenciada pelo Hibernate em vez de trocar a referência.
        plano.getBeneficios().clear();
        if (dto.beneficios() != null) {
            plano.getBeneficios().addAll(new ArrayList<>(dto.beneficios()));
        }
    }
}
