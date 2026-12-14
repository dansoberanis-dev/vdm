<?php
/* POST /gerador/api/login.php  { usuario, senha } -> cria sessão no servidor */
declare(strict_types=1);
require __DIR__ . '/lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') { vdm_erro('use POST', 405); }

$corpo = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($corpo)) { vdm_erro('corpo invalido', 400); }

$cfg = vdm_config();
$usuario = strtolower(trim((string)($corpo['usuario'] ?? '')));
$senha   = (string)($corpo['senha'] ?? '');

if ($usuario !== strtolower($cfg['usuario']) || !password_verify($senha, $cfg['senha_hash'])) {
    usleep(400000); // atrasa tentativa de força bruta
    vdm_erro('usuario ou senha incorretos', 401);
}

vdm_iniciar_sessao();
session_regenerate_id(true);
$_SESSION['vdm_auth'] = true;
vdm_json(array('ok' => true, 'usuario' => $cfg['usuario']));
