<?php
/* Histórico de propostas no servidor.
   GET    /gerador/api/propostas.php            -> lista (mais recentes primeiro)
   POST   /gerador/api/propostas.php            -> cria/atualiza um registro
   DELETE /gerador/api/propostas.php?id=...     -> remove um registro */
declare(strict_types=1);
require __DIR__ . '/lib.php';

vdm_exigir_login();
$cfg = vdm_config();
$arquivo = $cfg['arquivo_dados'];
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($metodo === 'GET') {
    $lista = vdm_ler_arquivo($arquivo);
    usort($lista, function ($a, $b) {
        return strcmp((string)($b['updatedAt'] ?? $b['createdAt'] ?? ''), (string)($a['updatedAt'] ?? $a['createdAt'] ?? ''));
    });
    vdm_json(array('ok' => true, 'total' => count($lista), 'propostas' => $lista));
}

if ($metodo === 'POST' || $metodo === 'PUT') {
    $bruto = file_get_contents('php://input');
    if ($bruto === false || strlen($bruto) > $cfg['max_corpo']) { vdm_erro('corpo grande demais', 413); }
    $registro = json_decode($bruto, true);
    if (!vdm_registro_valido($registro)) { vdm_erro('registro invalido', 400); }

    $trava = vdm_abrir_trava($arquivo);
    $lista = vdm_ler_arquivo($arquivo);
    $achou = false;
    foreach ($lista as $i => $existente) {
        if (($existente['id'] ?? null) === $registro['id']) {
            $registro['createdAt'] = $existente['createdAt'] ?? ($registro['createdAt'] ?? date('c'));
            $lista[$i] = $registro;
            $achou = true;
            break;
        }
    }
    if (!$achou) {
        $registro['createdAt'] = $registro['createdAt'] ?? date('c');
        array_unshift($lista, $registro);
    }
    $registro['updatedAt'] = $registro['updatedAt'] ?? date('c');
    vdm_gravar_arquivo($arquivo, $lista);
    flock($trava, LOCK_UN); fclose($trava);
    vdm_json(array('ok' => true, 'total' => count($lista), 'id' => $registro['id']));
}

if ($metodo === 'DELETE') {
    $id = $_GET['id'] ?? '';
    if (!vdm_id_valido($id)) { vdm_erro('id invalido', 400); }
    $trava = vdm_abrir_trava($arquivo);
    $lista = vdm_ler_arquivo($arquivo);
    $antes = count($lista);
    $lista = array_values(array_filter($lista, function ($p) use ($id) { return ($p['id'] ?? null) !== $id; }));
    vdm_gravar_arquivo($arquivo, $lista);
    flock($trava, LOCK_UN); fclose($trava);
    vdm_json(array('ok' => true, 'removidos' => $antes - count($lista), 'total' => count($lista)));
}

vdm_erro('metodo nao suportado', 405);
