<?php
/* GET /gerador/api/sessao.php -> informa se há sessão ativa */
declare(strict_types=1);
require __DIR__ . '/lib.php';
vdm_json(array('ok' => true, 'autenticado' => vdm_autenticado()));
