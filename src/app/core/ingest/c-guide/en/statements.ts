import type { VolumeGuide } from '../../guide';

export const STATEMENTS: VolumeGuide = {
  key: 'comandos',
  title: 'C statements',
  summary: 'if, switch, the for, while and do-while loops, break, continue, goto and return.',
  objective:
    'Control the flow of a program (decisions, loops and jumps) and know the pitfalls of each.',
  intro: [
    'Statements are the steps of a function, executed in sequence. The [overview](c/language/statements.html) shows the families: the compound statement (the block in braces), the expression statement (an expression ended by `;`), selection (`if`, `switch`), iteration (`for`, `while`, `do`) and jumps (`break`, `continue`, `goto`, `return`), plus labels.',
    'The pages are short, and most have an example you can run. Watch out for [`switch`](c/language/switch.html): without `break`, execution falls through to the next `case`, and the [`[[fallthrough]]`](c/language/attributes/fallthrough.html) attribute exists to say that this is on purpose.',
  ],
  cards: {
    'c/language/statements.html':
      'The families of statements, labels and the compound statement in braces.',
    'c/language/if.html':
      '`if` and `else`, and which `if` an `else` belongs to when there are two.',
    'c/language/switch.html':
      'Choosing by integer value with `case` and `default`, and falling through from one `case` to the next.',
    'c/language/for.html':
      'The loop with initialization, condition and step, and the variable declared in the `for` itself.',
    'c/language/while.html': 'The loop that tests the condition before each iteration.',
    'c/language/do.html': 'The loop that tests afterwards: the body runs at least once.',
    'c/language/continue.html':
      'Skips the rest of the current iteration: in a `for`, it goes on to the step and then the test; in `while` and `do`, straight to the test.',
    'c/language/break.html': 'Leaves the innermost loop or `switch`.',
    'c/language/attributes/fallthrough.html':
      '`[[fallthrough]]`, from C23: says that falling through to the next `case` is intentional.',
    'c/language/goto.html':
      'A jump to a label in the same function, what it cannot jump over (the declaration of a VLA) and the typical use: leaving nested loops.',
    'c/language/return.html': 'Ends the function and hands the value back to the caller.',
  },
  quiz: [
    {
      prompt: 'What is printed?',
      code: `int x = 2;
switch (x) {
case 1: puts("one");
case 2: puts("two");
case 3: puts("three");
default: puts("other");
}`,
      options: ['`two`', '`two` and `three`', '`two`, `three` and `other`', 'Nothing'],
      answer: 2,
      explanation:
        'The `switch` jumps to `case 2` and, without `break`, carries on through the following cases to the end of the block.',
      review: 'c/language/switch.html',
    },
    {
      prompt: 'How many times does the body of `do { ... } while (0);` run?',
      options: ['Never', 'Once', 'Forever', 'It depends on the compiler'],
      answer: 1,
      explanation:
        '`do-while` tests the condition after each iteration, so the body runs once before the first test. That is why macros with several statements are often wrapped in `do { ... } while (0)`.',
      review: 'c/language/do.html',
    },
    {
      prompt: 'What is printed?',
      code: `for (int i = 0; i < 5; i++) {
    if (i == 2) continue;
    if (i == 4) break;
    printf("%d ", i);
}`,
      options: ['`0 1 2 3`', '`0 1 3`', '`0 1`', '`0 1 3 4`'],
      answer: 1,
      explanation:
        'When `i == 2`, `continue` skips the `printf` and goes to `i++`. When `i == 4`, `break` leaves the loop before printing.',
      review: 'c/language/continue.html',
    },
    {
      prompt: 'Which `if` does the `else` belong to?',
      code: `if (a)
    if (b) puts("x");
else
    puts("y");`,
      options: [
        'To `if (a)`, as the indentation suggests',
        'To `if (b)`, the nearest one that has no `else` yet',
        'To neither: it is a compile error',
        'It depends on the compiler',
      ],
      answer: 1,
      explanation:
        'An `else` belongs to the nearest `if` that has no `else` yet, regardless of indentation. To attach it to `if (a)`, put braces around `if (b)`.',
      review: 'c/language/if.html',
    },
    {
      prompt:
        'A function `int f(void)` reaches its closing `}` without a `return`, and the caller uses the value. What happens?',
      options: [
        'It returns 0',
        'Undefined behavior',
        'A compile error, always',
        'It returns the last value computed',
      ],
      answer: 1,
      explanation:
        'Reaching the end of a value-returning function without a `return` is only a problem if the value is used, and then the behavior is undefined. The exception is `main`: reaching its end is the same as `return 0`.',
      review: 'c/language/return.html',
    },
  ],
};
