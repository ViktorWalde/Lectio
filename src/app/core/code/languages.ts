/**
 * Gramáticas do colorizador de código: o suficiente para ler melhor (palavras-chave, tipos,
 * textos, números, comentários), não um analisador da linguagem. Linguagem desconhecida fica
 * sem cor.
 */
export interface Grammar {
  /** Prefixos de comentário de linha. */
  readonly lineComment: readonly string[];
  readonly blockComment: boolean;
  /** Textos de várias linhas: `"""` (Kotlin, Python) e strings brutas `R"(...)"` (C++). */
  readonly tripleQuotes: boolean;
  readonly rawStrings: boolean;
  /** `#include <x>` (C, C++) ou anotações `@Nome` (Kotlin, Java, Python). */
  readonly meta: 'preprocessor' | 'annotation' | 'none';
  readonly keywords: ReadonlySet<string>;
  readonly types: ReadonlySet<string>;
  /** Identificador começando com maiúscula é tipo (convenção de C++, Kotlin, Java). */
  readonly capitalizedTypes: boolean;
}

const words = (list: string) => new Set(list.split(/\s+/).filter(Boolean));

const C_KEYWORDS = `if else for while do switch case default break continue return goto sizeof
  struct union enum typedef static extern const volatile inline register restrict true false NULL`;

const CPP_KEYWORDS = `${C_KEYWORDS} class namespace template typename using public private
  protected virtual override final friend operator new delete this try catch throw noexcept
  constexpr consteval constinit static_assert decltype auto mutable explicit nullptr co_await
  co_return co_yield concept requires static_cast dynamic_cast reinterpret_cast const_cast export
  import module alignas alignof thread_local`;

const C_TYPES = `void bool char short int long float double signed unsigned size_t ptrdiff_t
  int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t uintptr_t intptr_t`;

const CPP_TYPES = `${C_TYPES} wchar_t char8_t char16_t char32_t string string_view vector array
  span expected unexpected optional variant tuple pair map unordered_map set unordered_set
  unique_ptr shared_ptr weak_ptr function byte atomic mutex thread`;

const KOTLIN_KEYWORDS = `package import class interface object fun val var if else when for while
  do return break continue throw try catch finally in is as typealias this super null true false
  data sealed enum open abstract override private protected public internal companion inline
  suspend operator infix lateinit const vararg reified crossinline noinline out by init where
  annotation actual expect value`;

const KOTLIN_TYPES = `Any Unit Nothing Int Long Short Byte Double Float Boolean Char String List
  MutableList Map MutableMap Set MutableSet Array Sequence Flow`;

const JAVA_KEYWORDS = `package import class interface enum record extends implements new return if
  else for while do switch case default break continue throw throws try catch finally this super
  null true false public private protected static final abstract synchronized volatile transient
  native var instanceof sealed permits yield`;

const JAVA_TYPES = `void boolean byte char short int long float double String Object`;

const PYTHON_KEYWORDS = `def class return if elif else for while in not and or is None True False
  import from as with try except finally raise pass break continue lambda yield global nonlocal
  async await assert del match case`;

const PYTHON_TYPES = `int float str bool bytes list dict set tuple object`;

const SHELL_KEYWORDS = `if then else elif fi for in do done while until case esac function return
  export local readonly source echo cd exit`;

const JS_KEYWORDS = `const let var function return if else for while do switch case default break
  continue new class extends import export from as async await try catch finally throw typeof
  instanceof in of this super null undefined true false interface type implements readonly
  private public protected static enum`;

const JS_TYPES = `string number boolean void any unknown never object bigint symbol Promise Array
  Record Map Set`;

const cLike = (keywords: string, types: string): Grammar => ({
  lineComment: ['//'],
  blockComment: true,
  tripleQuotes: false,
  rawStrings: false,
  meta: 'none',
  keywords: words(keywords),
  types: words(types),
  capitalizedTypes: true,
});

const C = { ...cLike(C_KEYWORDS, C_TYPES), meta: 'preprocessor' as const };
const CPP = { ...C, keywords: words(CPP_KEYWORDS), types: words(CPP_TYPES), rawStrings: true };
const KOTLIN = { ...cLike(KOTLIN_KEYWORDS, KOTLIN_TYPES), tripleQuotes: true };
const JAVA = { ...cLike(JAVA_KEYWORDS, JAVA_TYPES), meta: 'annotation' as const };
const JS = { ...cLike(JS_KEYWORDS, JS_TYPES), capitalizedTypes: false };
const PYTHON: Grammar = {
  lineComment: ['#'],
  blockComment: false,
  tripleQuotes: true,
  rawStrings: false,
  meta: 'annotation',
  keywords: words(PYTHON_KEYWORDS),
  types: words(PYTHON_TYPES),
  capitalizedTypes: true,
};
const SHELL: Grammar = {
  ...PYTHON,
  tripleQuotes: false,
  meta: 'none',
  keywords: words(SHELL_KEYWORDS),
  types: words(''),
  capitalizedTypes: false,
};

const BY_NAME: Readonly<Record<string, Grammar>> = {
  c: C,
  h: C,
  cpp: CPP,
  'c++': CPP,
  cxx: CPP,
  hpp: CPP,
  kotlin: { ...KOTLIN, meta: 'annotation' },
  kt: { ...KOTLIN, meta: 'annotation' },
  java: JAVA,
  python: PYTHON,
  py: PYTHON,
  bash: SHELL,
  sh: SHELL,
  shell: SHELL,
  javascript: JS,
  js: JS,
  typescript: JS,
  ts: JS,
};

export function grammarFor(language: string | undefined): Grammar | undefined {
  return language ? BY_NAME[language.toLowerCase()] : undefined;
}
