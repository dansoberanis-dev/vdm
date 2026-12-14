<?php
/* Funções comuns da API de histórico do gerador. */
declare(strict_types=1);

function vdm_config(): array {
    static $cfg = null;
    if ($cfg === null) { $cfg = require __DIR__ . '/config.php'; }
    return $cfg;
}

function vdm_json(array $dados, int $codigo = 200): void {
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Robots-Tag: noindex, nofollow');
    header('Cache-Control: private, no-store, max-age=0');
    echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function vdm_erro(string $mensagem, int $codigo): void {
    vdm_json(array('ok' => false, 'erro' => $mensagem), $codigo);
}

function vdm_iniciar_sessao(): void {
    $cfg = vdm_config();
    if (session_status() !== PHP_SESSION_ACTIVE) {
        // Em algumas hospedagens a pasta de sessões padrão não é gravável.
        $caminho = (string)ini_get('session.save_path');
        if ($caminho === '' || !is_dir($caminho) || !is_writable($caminho)) {
            $alternativo = sys_get_temp_dir();
            if ($alternativo !== '' && is_dir($alternativo) && is_writable($alternativo)) {
                session_save_path($alternativo);
            }
        }
        session_name($cfg['sessao_nome']);
        session_set_cookie_params(array(
            'lifetime' => 0,
            'path'     => '/gerador/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        ));
        session_start();
    }
}

function vdm_autenticado(): bool {
    vdm_iniciar_sessao();
    return !empty($_SESSION['vdm_auth']);
}

function vdm_exigir_login(): void {
    if (!vdm_autenticado()) { vdm_erro('nao autenticado', 401); }
}

/* Trava de arquivo: evita duas gravações simultâneas corromperem o JSON. */
function vdm_abrir_trava(string $arquivo) {
    $dir = dirname($arquivo);
    if (!is_dir($dir)) { @mkdir($dir, 0775, true); }
    $trava = fopen($arquivo . '.lock', 'c');
    if (!$trava) { vdm_erro('nao foi possivel abrir a trava', 500); }
    if (!flock($trava, LOCK_EX)) { vdm_erro('trava ocupada', 500); }
    return $trava;
}

/* O arquivo de dados começa com uma guarda PHP: mesmo que a hospedagem ignore o .htaccess,
   abrir a URL do arquivo devolve vazio em vez do histórico. */
const VDM_GUARDA = "<?php exit; /* historico do gerador */ ?>\n";

function vdm_ler_arquivo(string $arquivo): array {
    if (!is_file($arquivo)) { return array(); }
    $bruto = file_get_contents($arquivo);
    if ($bruto === false || trim($bruto) === '') { return array(); }
    if (strpos($bruto, '<?php') === 0) {
        $pos = strpos($bruto, "?>" . "\n");
        $bruto = $pos === false ? '' : substr($bruto, $pos + 3);
    }
    $lista = json_decode($bruto, true);
    return is_array($lista) ? $lista : array();
}

function vdm_gravar_arquivo(string $arquivo, array $lista): void {
    $dir = dirname($arquivo);
    if (!is_dir($dir)) { @mkdir($dir, 0775, true); }
    $temporario = $arquivo . '.tmp';
    $json = json_encode($lista, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    $ok = file_put_contents($temporario, VDM_GUARDA . $json, LOCK_EX);
    if ($ok === false) { vdm_erro('falha ao gravar', 500); }
    if (!@rename($temporario, $arquivo)) { vdm_erro('falha ao publicar', 500); }
    @chmod($arquivo, 0664);
}

/* Limites básicos de tamanho/IDs para não aceitar lixo. */
function vdm_id_valido($id): bool {
    return is_string($id) && preg_match('/^[A-Za-z0-9._-]{1,64}$/', $id) === 1;
}

function vdm_registro_valido($r): bool {
    if (!is_array($r)) { return false; }
    if (!vdm_id_valido($r['id'] ?? null)) { return false; }
    return true;
}
