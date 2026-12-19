# Glossário de tradução

Vale para a tradução das páginas (camada 1, [docs/11 §5](../docs/11-politica-de-conteudo.md#5-tradução-duas-camadas)) e para o guia escrito em português. A regra, pedida em dez/2026: **o português fica só em português, com os termos técnicos em inglês**, iguais aos do original, para quem troca de edição reconhecer o termo.

## Ficam em inglês

- **Nomes de conceito da norma e da referência:** scope (block scope, file scope), lifetime, storage duration (automatic, static, thread, allocated), linkage (external, internal, no linkage), storage-class specifier, translation unit, translation phase, undefined behavior, unspecified behavior, implementation-defined behavior, as-if rule, observable behavior, sequence point, sequenced before, side effect, data race, memory order, value category, lvalue, rvalue, function designator, integer promotion, usual arithmetic conversions, conversion rank, effective type, strict aliasing, type punning, object representation, trap representation, compatible type, composite type, incomplete type, qualified type, qualifier, specifier, declarator, initializer, designator, designated initializer, compound literal, bit-field, flexible array member, VLA, null pointer, null pointer constant, constant expression, statement (compound statement, expression statement, selection statement, iteration statement, jump statement), label, prototype, variadic, default argument promotions, function-like macro, object-like macro, generic selection, value computation, full expression, unsequenced, indeterminately sequenced, maximal munch, code unit, temporary lifetime, attribute, token, punctuator, escape sequence, string literal, trigraph, digraph, defect report, integer constant, character constant, floating constant, character set (source character set, execution character set), enumeration, enumerated type, enumeration constant, enumerator, fused multiply-add.
- **Adjetivos:** `implementation-defined` fica em inglês também como adjetivo ("o valor é implementation-defined"). O adjetivo comum, fora do nome do conceito, fica em português: "um tipo compatível com `int`", "o tipo de retorno pode ser incompleto".
- **Jargão de uso diário:** array, struct, union, enum, string, header, buffer, loop, thread, overflow, cast, padding, alignment, wraparound, bit, byte.
- **Tudo que é código:** palavras-chave, nomes de tipo e de função, macros, opções do compilador.
- **Citações da norma:** o título da cláusula ("6.7.9 Initialization") é o do documento, em inglês.

## Ficam em português

Palavras comuns da programação, que têm tradução de uso corrente: função, variável, tipo, valor, objeto, expressão, operador, operando, declaração, definição, inicialização, conversão, ponteiro, constante, comentário, identificador, palavra-chave, compilador, programa, bloco, parâmetro, argumento, chamada, retorno, pré-processador, diretiva, macro, arquivo, biblioteca, ponto flutuante, inteiro, caractere.

## Marcas de versão

| Original            | Tradução          |
| :------------------ | :---------------- |
| (since C99)         | (desde C99)       |
| (until C23)         | (até C23)         |
| (deprecated in C23) | (obsoleto no C23) |
| (removed in C23)    | (removido no C23) |
| (optional)          | (opcional)        |
| (C23)               | (C23)             |

## Combinações

O termo em inglês entra inteiro, sem traduzir metade ("block scope", e não "scope de bloco"), com o artigo e a concordância do português: "o block scope", "a automatic storage duration", "um lvalue modificável", "o undefined behavior", "uma string literal", "os jump statements".
