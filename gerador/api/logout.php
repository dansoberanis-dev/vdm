<?php
/* POST /gerador/api/logout.php -> encerra a sessão */
declare(strict_types=1);
require __DIR__ . '/lib.php';
vdm_iniciar_sessao();
$_SESSION = array();
session_destroy();
vdm_json(array('ok' => true));
