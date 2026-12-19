import type { VolumeGuide } from '../../guide';

export const FUNCTIONS: VolumeGuide = {
  key: 'funcoes',
  title: 'C functions',
  summary:
    'Declaring and defining functions, prototypes, pass by value, inline, _Noreturn and variadic functions.',
  objective:
    'Declare, define and call functions, and understand prototypes, pass by value and variadic functions.',
  intro: [
    'A function gives a name to a block of statements (the body) and to a list of parameters. The [overview](c/language/functions.html) and the pages on [declaration](c/language/function_declaration.html) and [definition](c/language/function_definition.html) cover the essentials: prototypes, parameters and the fact that, in C, every argument is passed by value. To change an object that belongs to the caller, the function takes a pointer to it.',
    'The other three pages are more specific: [`inline`](c/language/inline.html), [`_Noreturn`](c/language/_Noreturn.html) and [variadic functions](c/language/variadic.html) such as `printf`, with `va_start`, `va_arg` and `va_end`.',
  ],
  cards: {
    'c/language/functions.html': 'What a function is in C, and why arguments are always copies.',
    'c/language/function_declaration.html':
      'Prototypes, the parameter list and the difference between `f()` and `f(void)` before C23.',
    'c/language/function_definition.html':
      'The function body, parameters as local variables and the `__func__` identifier.',
    'c/language/inline.html':
      '`inline`: the hint to expand the call in place, and the linkage rules that come with it.',
    'c/language/_Noreturn.html':
      '`_Noreturn`: functions that do not return, such as `exit` and `abort`. Deprecated in C23, which uses the `[[noreturn]]` attribute.',
    'c/language/variadic.html':
      'Variadic functions, which take a variable number of arguments, such as `printf`, and the `<stdarg.h>` macros.',
  },
  quiz: [
    {
      prompt: 'What is printed?',
      code: `#include <stdio.h>

void twice(int n) { n = n * 2; }

int main(void) {
    int x = 5;
    twice(x);
    printf("%d\\n", x);
}`,
      options: ['5', '10', '0', 'It depends on the compiler'],
      answer: 0,
      explanation:
        'In C, arguments are passed by value: `n` is a copy of `x`. To change `x`, the function would have to take an `int *` and be called as `twice(&x)`.',
      review: 'c/language/functions.html',
    },
    {
      prompt: 'Before C23, what did `int f();` say about the parameters of `f`?',
      options: [
        'That `f` takes no parameters',
        'Nothing: it was a declaration without a prototype, and calls were not checked',
        'That `f` takes an `int`',
        'That `f` is variadic',
      ],
      answer: 1,
      explanation:
        'Up to C17, `()` in a declaration meant “parameters not specified”, and the compiler did not check the calls; “no parameters” was written `(void)`. In C23, `()` means the same as `(void)`.',
      review: 'c/language/function_declaration.html',
    },
    {
      prompt: 'In a parameter, how is `int v[10]` treated?',
      options: [
        'As an array of 10 `int`, copied at the call',
        'As a pointer to `int`; the 10 does not count',
        'As a VLA',
        'It is not: arrays cannot be parameters',
      ],
      answer: 1,
      explanation:
        'A parameter declared as an array is adjusted to a pointer to the element type. That is why, inside the function, `sizeof v` gives the size of a pointer, not of the array.',
      review: 'c/language/array.html',
    },
    {
      prompt: 'What is `va_end` for in a variadic function?',
      options: [
        'It returns the last argument',
        'It ends the use of the `va_list` started with `va_start`, and must be called before the function returns',
        'It counts how many arguments were passed',
        'It is optional and does nothing',
      ],
      answer: 1,
      explanation:
        'Each `va_start` (or `va_copy`) needs a `va_end` in the same function. The language does not say how many arguments were passed: the function finds out some other way, such as the format string of `printf`.',
      review: 'c/language/variadic.html',
    },
    {
      prompt: 'Which of these standard library functions never returns to its caller?',
      options: ['`printf`', '`exit`', '`malloc`', '`strlen`'],
      answer: 1,
      explanation:
        '`exit` ends the program. That is why it is declared with `_Noreturn` (in C23, with the `[[noreturn]]` attribute, which replaced `_Noreturn`, now deprecated). With that mark, the compiler does not need to prepare for the call to return, and it warns if a function marked that way has a path that returns.',
      review: 'c/language/_Noreturn.html',
    },
  ],
};
