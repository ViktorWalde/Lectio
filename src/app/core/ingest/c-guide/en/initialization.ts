import type { VolumeGuide } from '../../guide';

export const INITIALIZATION: VolumeGuide = {
  key: 'inicializacao',
  title: 'C initialization',
  summary:
    'How to give an initial value to scalars, arrays, structs and unions, with designated initializers and the zero rule.',
  objective:
    'Initialize scalars, arrays and structs, and know the value of an object that has no initializer.',
  intro: [
    'Initializing means giving an object its first value in its own declaration. The [general page](c/language/initialization.html) answers the question that matters most: what an object without an initializer holds. Objects with static or thread storage duration start at zero; those with automatic storage duration have an indeterminate value.',
    'The other three pages cover each case: [scalars](c/language/scalar_initialization.html), [arrays](c/language/array_initialization.html) (including from a string literal) and [structs and unions](c/language/struct_initialization.html), with the designated initializers `.member = value` and `[index] = value`. They are four short pages: you can read the volume in one go.',
  ],
  cards: {
    'c/language/initialization.html':
      'When and how an object gets its first value, and what happens without an initializer.',
    'c/language/scalar_initialization.html':
      'Initializing numbers and pointers, with or without braces.',
    'c/language/array_initialization.html':
      'Brace-enclosed lists, string literals that initialize character arrays and index designators.',
    'c/language/struct_initialization.html':
      'Members in order or by name (`.x = 1`), nested structs and unions.',
  },
  quiz: [
    {
      prompt: 'What values does `a` hold after `int a[5] = {1, 2};`?',
      options: [
        '`1, 2` and garbage in the rest',
        '`1, 2, 0, 0, 0`',
        '`1, 2, 2, 2, 2`',
        'None: three values are missing and the code does not compile',
      ],
      answer: 1,
      explanation:
        'When the list has fewer values than the array, the remaining elements are initialized like objects with static storage duration: to zero.',
      review: 'c/language/array_initialization.html',
    },
    {
      prompt: 'What is the value of `int x;` declared inside a function, without an initializer?',
      options: [
        '0',
        'Indeterminate: reading it before assigning is an error',
        '-1',
        'The last value stored at that address, guaranteed',
      ],
      answer: 1,
      explanation:
        'Objects with automatic storage duration and no initializer have an indeterminate value, and reading it is an error (in many cases, undefined behavior). Global and `static` variables, on the other hand, start at zero.',
      review: 'c/language/initialization.html',
    },
    {
      prompt: 'How many elements does `s` have in `char s[] = "abc";`?',
      options: ['3', '4', '8', 'None: `s` is a pointer'],
      answer: 1,
      explanation:
        'The array gets the characters of the string literal and the null terminator `\'\\0\'`: 4 elements. By contrast, `char *p = "abc";` would only be a pointer to the literal.',
      review: 'c/language/array_initialization.html',
    },
    {
      prompt: 'What is the value of `p.y`?',
      code: `struct point { int x, y, z; };
struct point p = { .z = 3, .x = 1 };`,
      options: [
        'Indeterminate',
        '0',
        '3',
        'None: the members are out of order and the code does not compile',
      ],
      answer: 1,
      explanation:
        'Designated initializers may come in any order, and the members not mentioned are set to zero, as in any brace-enclosed initialization.',
      review: 'c/language/struct_initialization.html',
    },
    {
      prompt: 'Which of these declarations of a local array sets every element to zero?',
      options: ['`int v[100];`', '`int v[100] = {0};`', '`int v[100] = 0;`', '`int v[100] = {1};`'],
      answer: 1,
      explanation:
        'With `{0}`, the first element gets 0 and the others are zeroed by the incomplete-list rule. Without an initializer, a local array is indeterminate; `= 0` without braces is not valid for an array; and `{1}` puts 1 in the first element. In C23, `= {}` also zeroes everything.',
      review: 'c/language/array_initialization.html',
    },
  ],
};
