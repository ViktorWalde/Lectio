import type { VolumeGuide } from '../../guide';

export const DECLARATIONS: VolumeGuide = {
  key: 'declaracoes',
  title: 'C declarations',
  summary:
    'Pointers, arrays, structs, unions, enums, qualifiers, storage duration and linkage, typedef and attributes.',
  objective:
    'Read and write C declarations: pointers, arrays, structs, qualifiers, storage duration and linkage.',
  intro: [
    'Every variable, function and type in C starts with a declaration. The [declarations](c/language/declarations.html) page explains the general form, with specifiers on one side and declarators on the other: it is what makes something like `int *(*f)(void)` readable.',
    'Then come the types built from other types ([pointers](c/language/pointer.html), [arrays](c/language/array.html), [structs](c/language/struct.html), [unions](c/language/union.html), [enums](c/language/enum.html)), the qualifiers (`const`, `volatile`, `restrict`, `_Atomic`) and the [storage-class specifiers](c/language/storage_duration.html), which decide the storage duration (how long the object exists) and the linkage (whether the same name in another scope or another file refers to the same entity). Where the name is visible is its scope, which depends on where it is declared. The C23 attributes, at the end, can wait for a second read.',
  ],
  cards: {
    'c/language/declarations.html':
      'The general form of a declaration: specifiers, declarators and how to read compound declarations.',
    'c/language/constexpr.html':
      '`constexpr`, from C23: objects whose value is fixed at compile time.',
    'c/language/pointer.html':
      'Pointers to objects and to functions, the null pointer and the pointer to `void`.',
    'c/language/array.html':
      'Arrays of fixed, variable (VLA) and unknown size, and how they turn into pointers.',
    'c/language/enum.html': 'Enums: named integer constants and, in C23, a fixed underlying type.',
    'c/language/storage_duration.html':
      '`auto`, `register`, `static`, `extern` and `_Thread_local`: storage duration and linkage. Includes the short page on `auto`.',
    'c/language/const.html':
      '`const`: objects that do not change after initialization, and pointers to `const`.',
    'c/language/static_storage_duration.html':
      'Static storage duration: objects that exist from the start to the end of the program.',
    'c/language/file_scope.html':
      'File scope: names declared outside any function, visible to the end of the file.',
    'c/language/thread_storage_duration.html':
      'Thread storage duration: objects with one copy per thread.',
    'c/language/volatile.html':
      '`volatile`: accesses the compiler may not remove or reorder relative to each other, for hardware registers and signal handlers.',
    'c/language/restrict.html':
      '`restrict`: the promise that a pointer is the only way to reach that object, which enables optimizations.',
    'c/language/struct.html':
      'Structs: members in sequence, padding, the flexible array member and anonymous structs.',
    'c/language/union.html':
      'Unions: members that share the same storage, and reading a member other than the last one written (type punning).',
    'c/language/bit_field.html':
      'Bit-fields: members with a width in bits, and what is left to the compiler.',
    'c/language/_Alignas.html':
      '`_Alignas` (`alignas` in C23): asking for a stricter alignment for an object.',
    'c/language/typedef.html': '`typedef`: a new name for an existing type.',
    'c/language/typeof.html':
      '`typeof` and `typeof_unqual`, from C23: the type of an expression, for use in a declaration.',
    'c/language/_Static_assert.html': 'Checks done at compile time, with a custom error message.',
    'c/language/atomic.html': '`_Atomic`: types with indivisible access across threads.',
    'c/language/extern.html':
      'External and tentative definitions: how a variable is shared between files.',
    'c/language/attributes.html': 'The `[[...]]` attribute syntax, from C23.',
    'c/language/attributes/deprecated.html':
      '`[[deprecated]]`: marks what should no longer be used.',
    'c/language/attributes/nodiscard.html':
      '`[[nodiscard]]`: asks for a warning when the returned value is ignored.',
    'c/language/attributes/maybe_unused.html':
      '`[[maybe_unused]]`: silences the warning about a name declared and not used.',
    'c/language/attributes/noreturn.html':
      '`[[noreturn]]`: functions that never return, such as the ones that end the program.',
    'c/language/attributes/reproducible.html':
      '`[[unsequenced]]` and `[[reproducible]]`: functions without side effects, whose calls the compiler may reuse.',
  },
  quiz: [
    {
      prompt: 'What does `int *p, q;` declare?',
      options: [
        'Two pointers to `int`',
        '`p`, a pointer to `int`, and `q`, an `int`',
        'A pointer to a pointer',
        'Nothing: it is a compile error',
      ],
      answer: 1,
      explanation:
        'The `*` belongs to the declarator of `p`, not to the base type. So `q` is a plain `int`. For two pointers: `int *p, *q;`.',
      review: 'c/language/declarations.html',
    },
    {
      prompt: 'What is the difference between `const int *p` and `int *const p`?',
      options: [
        'None: they are the same declaration',
        'In the first, the `int` cannot be changed through `p`; in the second, `p` cannot be made to point elsewhere',
        'In the first, `p` cannot change; in the second, the `int` cannot change',
        'Only the second compiles',
      ],
      answer: 1,
      explanation:
        'Read right to left: `const int *p` is a pointer to a constant `int`; `int *const p` is a constant pointer to `int`.',
      review: 'c/language/const.html',
    },
    {
      prompt: 'What do three calls in a row to `f()` print?',
      code: `void f(void) {
    static int n = 0;
    n++;
    printf("%d ", n);
}`,
      options: ['`1 1 1`', '`1 2 3`', '`0 1 2`', 'It depends on the order of evaluation'],
      answer: 1,
      explanation:
        'With `static`, `n` has static storage duration: it is initialized only once, before the program starts, and keeps its value between calls.',
      review: 'c/language/storage_duration.html',
    },
    {
      prompt: 'Is `sizeof(struct s)` always equal to `sizeof(char) + sizeof(int)`?',
      code: 'struct s { char c; int i; };',
      options: [
        'Yes: the standard forbids space between members',
        'No: there may be padding bytes between the members and at the end, because of alignment',
        'Yes, except for structs that contain arrays',
        'No: `sizeof` does not apply to structs',
      ],
      answer: 1,
      explanation:
        'The compiler may put padding bytes after `c` so that `i` is aligned. With a 4-byte `int` and alignment 4, `sizeof(struct s)` is usually 8.',
      review: 'c/language/struct.html',
    },
    {
      prompt: 'What does `extern int counter;` at the top of a file do?',
      options: [
        'It defines `counter` and reserves memory for it',
        'It declares `counter` without defining it: the definition is elsewhere in the program',
        'It makes `counter` visible only in this file',
        'It initializes `counter` to zero',
      ],
      answer: 1,
      explanation:
        '`extern` without an initializer declares an object with external linkage without defining it. The definition, which reserves the memory, is in one file of the program, and only one.',
      review: 'c/language/extern.html',
    },
  ],
};
