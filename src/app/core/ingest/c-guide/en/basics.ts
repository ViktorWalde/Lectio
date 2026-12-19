import type { VolumeGuide } from '../../guide';

export const BASICS: VolumeGuide = {
  key: 'basicos',
  title: 'C basic concepts',
  summary:
    'How source code becomes a program, identifiers, scope, lifetime, types, objects, the main function and undefined behavior.',
  objective:
    'Understand how a C program is translated and what scope, lifetime, type and object mean.',
  intro: [
    'This volume gathers the concepts that the rest of the reference uses all the time: how the source file goes through the [translation phases](c/language/translation_phases.html), what an [identifier](c/language/identifier.html) is and where it is valid (its [scope](c/language/scope.html)), how long an object exists (its [lifetime](c/language/lifetime.html)) and how [types](c/language/type.html) are organized.',
    'On a first read, start with the [`main` function](c/language/main_function.html), go on to scope, lifetime and [arithmetic types](c/language/arithmetic_types.html), and keep the [memory model](c/language/memory_model.html) and the ASCII chart for reference. Learn the idea of [undefined behavior](c/language/behavior.html) early: a program that has it may do anything, including appear to work.',
  ],
  cards: {
    'c/language/basic_concepts.html':
      'The vocabulary the reference uses, a starting point for the terms on the other pages.',
    'c/comment.html': '`/* */` and `//` comments, and why the first kind does not nest.',
    'c/language/ascii.html':
      'The full ASCII chart, in decimal, octal and hexadecimal. For reference.',
    'c/language/charset.html':
      'The characters every compiler accepts in source code and how text is encoded.',
    'c/language/translation_phases.html':
      'The eight translation phases from source file to program: line splicing, preprocessing, translation and linking.',
    'c/language/operator_alternative.html':
      'Alternative spellings of operators, such as `and` and `<:`, for keyboards that lack some symbols.',
    'c/language/punctuators.html': 'Every punctuator in the language and where it appears.',
    'c/language/identifier.html':
      'Which identifiers are valid and which are reserved for the compiler and the library.',
    'c/language/scope.html':
      'Where an identifier can be used: block scope, file scope, function scope and function prototype scope.',
    'c/language/lifetime.html': 'Lifetime: when an object starts to exist and when it stops.',
    'c/language/name_space.html':
      'How the compiler finds the declaration of a name (lookup), and why labels, tags and members do not clash.',
    'c/language/type.html':
      'How types are classified, and compatible, composite and incomplete types.',
    'c/language/arithmetic_types.html':
      'The number and character types (`bool`, `char`, integers, floating-point, complex) and the range of values of each.',
    'c/language/object.html':
      'What an object is, object representation, effective type, the strict aliasing rule and alignment.',
    'c/language/main_function.html':
      'Where the program starts: the valid forms of `main`, its arguments and its return value.',
    'c/language/as_if.html':
      'The as-if rule, which lets the compiler optimize freely as long as the observable behavior does not change.',
    'c/language/behavior.html':
      'Undefined, unspecified and implementation-defined behavior, and what the optimizer does with them.',
    'c/language/memory_model.html':
      'The memory model: bytes, memory locations and data races between threads.',
    'c/keyword.html': 'The keywords, each one linked to the page that explains it.',
  },
  quiz: [
    {
      prompt: 'Which of these forms of `main` must every hosted compiler accept?',
      options: [
        '`void main(void)`',
        '`int main(void)`',
        '`char main(int argc)`',
        '`main(char *argv)`',
      ],
      answer: 1,
      explanation:
        'The standard guarantees `int main(void)` and `int main(int argc, char *argv[])` (or equivalent forms). Some compilers accept `void main`, but it is not portable.',
      review: 'c/language/main_function.html',
    },
    {
      prompt: 'What value does `main` return?',
      code: `int x = 1;

int main(void) {
    int x = 2;
    {
        int x = 3;
    }
    return x;
}`,
      options: [
        '1',
        '2',
        '3',
        'None: the program does not compile, because `x` is declared three times',
      ],
      answer: 1,
      explanation:
        'Each `x` lives in a different scope: file scope, the block scope of the body of `main`, and the inner block. At the `return`, the inner block has ended, and the nearest name is the `x` of the body of `main`, which is 2.',
      review: 'c/language/scope.html',
    },
    {
      prompt: 'What happens when the caller uses `*f()`?',
      code: `int *f(void) {
    int n = 42;
    return &n;
}`,
      options: [
        'It reads 42, because the value is still in memory',
        'Undefined behavior: `n` stopped existing when `f` returned',
        'A compile error, always',
        'It reads 0, because the memory is cleared when the function returns',
      ],
      answer: 1,
      explanation:
        '`n` has automatic storage duration: its lifetime ends when the function returns. The returned pointer dangles, and using it is undefined behavior, even when it seems to work.',
      review: 'c/language/lifetime.html',
    },
    {
      prompt: 'Why may the compiler delete a test like `if (x + 1 < x)` when `x` is an `int`?',
      options: [
        'Because signed integer overflow is undefined behavior, and the compiler may assume it does not happen',
        'Because the standard defines `x + 1` as always greater than `x`',
        'Because comparisons between `int` values are resolved by the preprocessor',
        'It may not: deleting the test would be a compiler bug',
      ],
      answer: 0,
      explanation:
        'Signed integer overflow is undefined behavior. The optimizer may assume it never happens, so `x + 1 < x` is always false and the test disappears. With `unsigned`, the arithmetic wraps around and the test would still mean something.',
      review: 'c/language/behavior.html#UB_and_optimization',
    },
    {
      prompt: 'How does the compiler read `/* a /* b */ c */`?',
      options: [
        'As a single comment, from the first `/*` to the last `*/`',
        'The comment ends at the first `*/`; the rest, `c */`, is read as code',
        'The preprocessor removes all of it, without error',
        'As a line comment',
      ],
      answer: 1,
      explanation:
        '`/* */` comments do not nest: the first `*/` closes the comment. What comes after it, `c */`, is code again, and here it is a syntax error.',
      review: 'c/comment.html',
    },
  ],
};
