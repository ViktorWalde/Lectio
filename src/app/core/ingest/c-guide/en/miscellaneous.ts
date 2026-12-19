import type { VolumeGuide } from '../../guide';

export const MISCELLANEOUS: VolumeGuide = {
  key: 'diversos',
  title: 'C miscellaneous topics',
  summary:
    'The history of C versions, from K&R to C23, conformance with the standard, inline assembly and analyzability.',
  objective:
    'Place the versions of C and know what the standard requires of compilers and programs.',
  intro: [
    'The last volume gathers what does not fit in the others. The [history of C](c/language/history.html) lists what each version brought, from Kernighan and Ritchie’s C to C23: look it up when a page marks something as “(since C11)”.',
    '[Conformance](c/language/conformance.html) explains what the standard requires of a compiler and of a program, [inline assembly](c/language/asm.html) shows the `asm` extension, and [analyzability](c/language/analyzability.html) covers the optional annex that limits the effects of undefined behavior.',
  ],
  cards: {
    'c/language/history.html': 'What changed in each version: C89, C95, C99, C11, C17 and C23.',
    'c/language/conformance.html':
      'Conforming programs and implementations, and the hosted and freestanding environments.',
    'c/language/asm.html':
      'The `asm` declaration, which embeds machine instructions in the code, and how it differs between compilers.',
    'c/language/analyzability.html':
      'Annex L, optional, which separates bounded undefined behavior from critical undefined behavior.',
  },
  quiz: [
    {
      prompt: 'Which version of C brought `//` comments, the `long long` type and VLAs?',
      options: ['C89', 'C99', 'C11', 'C23'],
      answer: 1,
      explanation:
        'All three arrived in C99, along with `_Bool`, `inline` and designated initializers.',
      review: 'c/language/history.html',
    },
    {
      prompt: 'What is a freestanding environment?',
      options: [
        'A compiler without optimizations',
        'An environment without an operating system, where only part of the standard library is required and the program may not start at `main`',
        'A program that does not use pointers',
        'An environment that only accepts C89',
      ],
      answer: 1,
      explanation:
        'In embedded systems and operating system kernels, the standard requires only a few headers (such as `<stddef.h>` and `<stdint.h>`), and the program entry point is implementation-defined.',
      review: 'c/language/conformance.html',
    },
    {
      prompt:
        'Which version made `bool`, `true` and `false` keywords, with no need for `<stdbool.h>`?',
      options: ['C99', 'C11', 'C17', 'C23'],
      answer: 3,
      explanation:
        'In C99 the type was called `_Bool`, and `bool`, `true` and `false` were macros from `<stdbool.h>`. C23 made them keywords.',
      review: 'c/language/bool_constant.html',
    },
    {
      prompt: 'Is inline assembly (`asm`) part of standard C?',
      options: [
        'Yes, with the same syntax in every compiler',
        'No: in C it is an extension, and its form and meaning depend on the compiler',
        'It does not exist in any C compiler',
        'Yes, since C23',
      ],
      answer: 1,
      explanation:
        'The standard only lists `asm` among the common extensions. Each compiler defines its own syntax: GCC and Clang use `asm("..." : outputs : inputs)`, for example.',
      review: 'c/language/asm.html',
    },
  ],
};
