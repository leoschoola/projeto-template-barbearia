package br.com.fahcortes.api.dto;

/**
 * Regra compartilhada para campos de imagem (foto do barbeiro, imagem do produto).
 *
 * Aceita só imagem raster em data URL base64 (png, jpeg, webp, gif) ou um link https.
 * SVG fica de fora de propósito: é XML e pode carregar script se aberto direto no navegador.
 */
final class ImagemValida {

    static final String REGEX = "^(data:image/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+|https://\\S+)$";

    static final String MENSAGEM = "a imagem deve ser PNG, JPEG, WebP ou GIF (base64) ou um link https";

    private ImagemValida() {
    }
}
