import type { VolumeGuide } from '../../guide';

export const EXPRESSIONS: VolumeGuide = {
  key: 'expressoes',
  title: 'C expressions',
  summary:
    'Operators, constants, string literals, implicit conversions, order of evaluation and precedence.',
  objective:
    'Read any C expression: precedence, implicit conversions and what the order of evaluation does not guarantee.',
  intro: [
    'An expression is a computation: operators applied to operands. This volume starts with the [overview](c/language/expressions.html) and the [value categories](c/language/value_category.html) (what an lvalue is), goes through constants and literals and then reaches the operators, one group per page.',
    'Three pages prevent most mistakes: the [precedence table](c/language/operator_precedence.html), the [implicit conversions](c/language/conversion.html) (why `-1 < 1u` is false) and the [order of evaluation](c/language/eval_order.html), which explains why `i = i++ + 1` has no defined result.',
  ],
  cards: {
    'c/language/expressions.html':
      'What an expression is, the groups of operators and the expressions that are not evaluated, such as the operand of `sizeof`.',
    'c/language/value_category.html':
      'Lvalues and non-lvalues: an lvalue designates an object, and only a modifiable lvalue (not `const`, not an array) can be assigned to.',
    'c/language/eval_order.html':
      'What the language guarantees, and what it does not, about the order in which operands are computed: sequence points and side effects.',
    'c/language/integer_constant.html':
      'Integers in code in decimal, octal, hexadecimal or binary, suffixes such as `u` and `ll`, and the type each one gets.',
    'c/language/floating_constant.html':
      'Floating-point numbers in code, such as `1.5`, `1e-3` and `0x1p4`, and the `f` and `l` suffixes.',
    'c/language/character_constant.html':
      "Character constants in single quotes, such as `'a'`, and the `u8`, `u`, `U` and `L` prefixes.",
    'c/language/escape.html':
      'Backslash escape sequences, such as `\\n`, `\\t` and `\\x41`, inside characters and strings.',
    'c/language/bool_constant.html': '`true` and `false`, which became keywords in C23.',
    'c/language/nullptr.html': '`nullptr`, the C23 null pointer constant, with its own type.',
    'c/language/string_literal.html':
      'String literals in double quotes: their type, how adjacent literals are joined and why they must not be modified.',
    'c/language/compound_literal.html':
      'Compound literals: unnamed objects created in the middle of an expression, such as `(int[]){1, 2, 3}`.',
    'c/language/constant_expression.html':
      'Constant expressions, computed at compile time: required for the size of arrays that are not VLAs, for `case` labels and for initializers of static objects.',
    'c/language/conversion.html':
      'The conversions that happen on their own: integer promotion, the usual arithmetic conversions and array-to-pointer conversion.',
    'c/language/operator_member_access.html':
      '`[]`, `*`, `&`, `.` and `->`: subscript, indirection, address-of and member access.',
    'c/language/operator_logical.html': '`!`, `&&` and `||`, with short-circuit evaluation.',
    'c/language/operator_comparison.html':
      '`<`, `>`, `<=`, `>=`, `==` and `!=`, which yield an `int` that is 0 or 1.',
    'c/language/operator_arithmetic.html':
      'Addition, multiplication, division, remainder, bitwise operations and shifts, with the overflow rules.',
    'c/language/operator_assignment.html':
      'Assignment `=` and compound assignment, such as `+=` and `<<=`.',
    'c/language/operator_incdec.html':
      '`++` and `--`, before and after the operand, and the value each form yields.',
    'c/language/operator_other.html':
      'Function call, the comma operator, the conditional operator `?:` and the rest.',
    'c/language/sizeof.html': '`sizeof`: the size in bytes of a type or an expression.',
    'c/language/_Alignof.html': '`_Alignof` (`alignof` in C23): the alignment a type requires.',
    'c/language/cast.html':
      'The cast, an explicit conversion with `(type)`, and what it can and cannot convert.',
    'c/language/operator_precedence.html':
      'Precedence and associativity of every operator in one table. Worth keeping at hand.',
    'c/language/generic.html': '`_Generic`: picks an expression by type, at compile time.',
  },
  quiz: [
    {
      prompt: 'What is the value of `7 / 2 * 2`?',
      options: ['7', '6', '8', '7.0'],
      answer: 1,
      explanation:
        '`/` and `*` have the same precedence and associate left to right: `(7 / 2) * 2`. Between integers, `7 / 2` is 3 (the division discards the fractional part), and `3 * 2` is 6.',
      review: 'c/language/operator_arithmetic.html',
    },
    {
      prompt: 'What is printed, with a 32-bit `int`?',
      code: `unsigned int u = 1;
int i = -1;
if (i < u) puts("less");
else puts("greater or equal");`,
      options: [
        '`less`',
        '`greater or equal`',
        'Nothing: the code does not compile',
        'It depends on the order of evaluation',
      ],
      answer: 1,
      explanation:
        'In the usual arithmetic conversions, the `int` becomes `unsigned int`: -1 turns into 4294967295, the largest unsigned value, which is not less than 1. Compilers warn about it with `-Wsign-compare`, which GCC enables with `-Wextra` in C.',
      review: 'c/language/conversion.html#Usual_arithmetic_conversions',
    },
    {
      prompt: 'Which of these expressions has undefined behavior?',
      options: ['`i = i + 1`', '`i++, i++`', '`a[i] = i++`', '`f() + g()`'],
      answer: 2,
      explanation:
        'In `a[i] = i++`, `i` is read in the subscript and modified by the side effect of `i++` with no ordering between them: undefined behavior. The comma operator orders its two parts, and in `f() + g()` only the order of the calls is unspecified, which is not undefined.',
      review: 'c/language/eval_order.html',
    },
    {
      prompt: 'In `p && *p == 0`, what happens if `p` is a null pointer?',
      options: [
        '`*p` is evaluated anyway, and the program may crash',
        '`*p` is not evaluated: `&&` stops at the first false operand',
        'It depends on the compiler',
        'Using a pointer with `&&` is a compile error',
      ],
      answer: 1,
      explanation:
        '`&&` evaluates the left operand first and, if it is false (here, the null pointer), does not evaluate the right one. That is why this pattern is the usual way to test a pointer before using it.',
      review: 'c/language/operator_logical.html',
    },
    {
      prompt: "What is the type of `'a'` in C?",
      options: ['`char`', '`int`', '`unsigned char`', '`const char`'],
      answer: 1,
      explanation:
        "In C, a plain character constant such as `'a'` has type `int` (in C++ it is `char`). That is why `sizeof 'a'` is usually 4 in C.",
      review: 'c/language/character_constant.html',
    },
    {
      prompt: 'What is the value of `n`?',
      code: `int a[10];
size_t n = sizeof a / sizeof a[0];`,
      options: ['10', '40', 'The size of a pointer divided by 4', '1'],
      answer: 0,
      explanation:
        'Here `a` is the array itself: `sizeof a` is its whole size in bytes, and dividing by the size of one element gives the number of elements. In a function that takes the array as a parameter the trick fails, because there the parameter is a pointer.',
      review: 'c/language/sizeof.html',
    },
  ],
};
