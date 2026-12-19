import type { VolumeGuide } from '../../guide';

export const PREPROCESSOR: VolumeGuide = {
  key: 'preprocessador',
  title: 'The C preprocessor',
  summary:
    '#include, #define, function-like macros, conditional compilation, #pragma, #error and #embed.',
  objective:
    'Use the preprocessor safely: file inclusion, macros, conditional compilation and diagnostics.',
  intro: [
    'Before compilation proper, the [preprocessor](c/preprocessor.html) works on text only: it includes files, replaces macros and chooses which parts go in. It runs in phase 4 of the [translation phases](c/language/translation_phases.html), and the compiler receives the result as a single file, the translation unit.',
    'The most used pages are [`#include`](c/preprocessor/include.html), [`#define`](c/preprocessor/replace.html) and [conditional compilation](c/preprocessor/conditional.html), with `#if` and `#ifdef`. In function-like macros, remember that the replacement is textual: parentheses around each parameter and around the whole body prevent precedence surprises.',
  ],
  cards: {
    'c/preprocessor.html': 'The directives, and what the preprocessor does before the compiler.',
    'c/preprocessor/conditional.html':
      '`#if`, `#ifdef`, `#ifndef`, `#elif`, `#else` and `#endif`: including a part or not, depending on a condition.',
    'c/preprocessor/replace.html':
      '`#define` and `#undef`, function-like macros, the `#` and `##` operators and the predefined macros, such as `__FILE__` and `__LINE__`.',
    'c/preprocessor/include.html':
      '`#include <...>` and `#include "..."`, and where each form looks for the header.',
    'c/preprocessor/impl.html': '`#pragma` and the standard pragmas, such as `STDC FP_CONTRACT`.',
    'c/preprocessor/line.html':
      '`#line`: changing the line number and file name that appear in messages.',
    'c/preprocessor/error.html':
      '`#error` and, in C23, `#warning`: stopping the compilation or just warning, with a message.',
    'c/preprocessor/embed.html':
      '`#embed`, from C23: including the contents of a binary file as a list of bytes.',
  },
  quiz: [
    {
      prompt: 'What is the value of `r`?',
      code: `#define TWICE(x) x * 2
int r = TWICE(1 + 2);`,
      options: ['6', '5', '3', 'None: it is a compile error'],
      answer: 1,
      explanation:
        'The macro replaces text: `TWICE(1 + 2)` becomes `1 + 2 * 2`, which is 5. With `#define TWICE(x) ((x) * 2)`, the result would be 6.',
      review: 'c/preprocessor/replace.html',
    },
    {
      prompt:
        'In a header, what is the pair `#ifndef FILE_H` / `#define FILE_H`, closed by `#endif` at the end, for?',
      options: [
        'Speeding up compilation with a cache',
        'Keeping the contents of the header from going into the same translation unit twice',
        'Marking the header as private',
        'Failing if the file does not exist',
      ],
      answer: 1,
      explanation:
        'On the first inclusion, `FILE_H` does not exist yet: the contents go in and define the macro. On the next ones, `#ifndef` is false and the contents are skipped.',
      review: 'c/preprocessor/conditional.html',
    },
    {
      prompt: 'What is printed?',
      code: `#define TEXT(x) #x
puts(TEXT(hello));`,
      options: ['`hello`', '`TEXT(hello)`', 'Nothing: `hello` was not declared', '`x`'],
      answer: 0,
      explanation:
        'The `#` operator turns the macro argument into a string literal: `TEXT(hello)` becomes `"hello"`.',
      review: 'c/preprocessor/replace.html',
    },
    {
      prompt: 'What is the difference between `#include <stdio.h>` and `#include "my.h"`?',
      options: [
        'None',
        'The quoted form first does its own search (usually in the folder of the current file) and, if that fails, searches like the `< >` form',
        'The `< >` form only accepts `.h` files',
        'The quoted form only exists in C++',
      ],
      answer: 1,
      explanation:
        'Both search places are defined by the compiler. The quoted form usually starts with the folder of the including file and, if that fails, repeats the search as if it were `< >`.',
      review: 'c/preprocessor/include.html',
    },
    {
      prompt: 'When are macros expanded?',
      options: [
        'At link time, after compilation',
        'In translation phase 4, before the program is parsed',
        'While the program runs',
        'In translation phase 1, when the characters are read',
      ],
      answer: 1,
      explanation:
        'Directives are executed and macros expanded in phase 4. Before that, lines ending in `\\` have already been spliced (phase 2) and comments have become spaces (phase 3).',
      review: 'c/language/translation_phases.html',
    },
  ],
};
