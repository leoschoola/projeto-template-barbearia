package br.com.fahcortes.api.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "barbeiros")
public class Barbeiro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;

    private String especialidade;

    private String experiencia;

    private String fotoUrl;

    // Remoção é lógica: barbeiros com histórico de agendamentos não podem sumir do banco.
    private boolean ativo = true;

    // Conta de login (role BARBEIRO) usada para ver a própria agenda. Opcional.
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private User usuario;

    @ManyToMany
    @JoinTable(
            name = "barbeiro_curtidas",
            joinColumns = @JoinColumn(name = "barbeiro_id"),
            inverseJoinColumns = @JoinColumn(name = "user_id")
    )
    @BatchSize(size = 50)
    private Set<User> curtidas = new HashSet<>();

    public Barbeiro() {
    }

    public Barbeiro(String nome, String especialidade, String experiencia, String fotoUrl) {
        this.nome = nome;
        this.especialidade = especialidade;
        this.experiencia = experiencia;
        this.fotoUrl = fotoUrl;
    }

    public void curtir(User user) {
        curtidas.add(user);
    }

    public void descurtir(User user) {
        curtidas.removeIf(u -> u.getId().equals(user.getId()));
    }

    public boolean foiCurtidoPor(Long userId) {
        return userId != null && curtidas.stream().anyMatch(u -> u.getId().equals(userId));
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getEspecialidade() {
        return especialidade;
    }

    public void setEspecialidade(String especialidade) {
        this.especialidade = especialidade;
    }

    public String getExperiencia() {
        return experiencia;
    }

    public void setExperiencia(String experiencia) {
        this.experiencia = experiencia;
    }

    public String getFotoUrl() {
        return fotoUrl;
    }

    public void setFotoUrl(String fotoUrl) {
        this.fotoUrl = fotoUrl;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public void setAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    public User getUsuario() {
        return usuario;
    }

    public void setUsuario(User usuario) {
        this.usuario = usuario;
    }

    public Set<User> getCurtidas() {
        return curtidas;
    }

    public void setCurtidas(Set<User> curtidas) {
        this.curtidas = curtidas;
    }
}
