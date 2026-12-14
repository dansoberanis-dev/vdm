<?php
/* VDEMETRIO — Gerador de Propostas: configuração da API de histórico.
   Troque a senha abaixo gerando um novo hash:
     php -r 'echo password_hash("SUA-SENHA", PASSWORD_DEFAULT), "\n";'
   e cole o resultado no lugar do hash. */
return array(
    'usuario'      => 'VDEMETRIO',
    'senha_hash'   => '$2y$12$/.RyraZbS7grcGdGZ0E9tu0wzqw61j2w3Sll5aKzffJlfiJyARjHq',
    'arquivo_dados'=> __DIR__ . '/../dados/propostas.php',
    'max_corpo'    => 2097152, // 2 MB por requisição
    'sessao_nome'  => 'vdm_gerador',
);
