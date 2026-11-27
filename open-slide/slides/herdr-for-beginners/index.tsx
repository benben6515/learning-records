import { useSlidePageNumber } from '@open-slide/core';
import type { DesignSystem, Keyframe, Page, SlideMeta, SlideTransition } from '@open-slide/core';

import coverPony from './assets/cover-pony.png';

export const design: DesignSystem = {
  palette: {
    bg: '#faf7f2',
    text: '#1c1917',
    accent: '#e8590c',
  },
  fonts: {
    display: '"Inter", "SF Pro Display", "PingFang TC", system-ui, -apple-system, sans-serif',
    body: '"Inter", "SF Pro Display", "PingFang TC", system-ui, -apple-system, sans-serif',
  },
  typeScale: {
    hero: 120,
    body: 34,
  },
  radius: 16,
};

// ─── palette extras（DesignSystem 以外的顏色，純常數）────────────────────────
const MUTED = '#8a8177';
const CARD = '#ffffff';
const LINE = '#eae2d6';
const GREEN = '#0e9f6e';
const RED = '#e03131';
const BLUE = '#3b82f6';
const GRAY = '#b8afa3';
const TERM_BG = '#211d19';
const TERM_FG = '#e8e2d8';

const MONO = '"SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace';

const fill = {
  width: '100%',
  height: '100%',
  fontFamily: 'var(--osd-font-body)',
} as const;

// ─── shared components ──────────────────────────────────────────────────────

const Eyebrow = ({ children, color = 'var(--osd-accent)' }: { children: React.ReactNode; color?: string }) => (
  <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: '0.18em', color }}>{children}</div>
);

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2
    style={{
      fontFamily: 'var(--osd-font-display)',
      fontSize: 68,
      fontWeight: 800,
      lineHeight: 1.15,
      margin: 0,
      color: 'var(--osd-text)',
    }}
  >
    {children}
  </h2>
);

const Footer = () => {
  const { current, total } = useSlidePageNumber();
  return (
    <div
      style={{
        position: 'absolute',
        left: 120,
        right: 120,
        bottom: 44,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: 22,
        color: MUTED,
      }}
    >
      <span>herdr for beginners</span>
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
        {String(current).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </span>
    </div>
  );
};

const StatusDot = ({ color }: { color: string }) => (
  <span
    style={{
      width: 16,
      height: 16,
      borderRadius: 999,
      background: color,
      display: 'inline-block',
      flexShrink: 0,
    }}
  />
);

const StatusChip = ({ color, label }: { color: string; label: string }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      padding: '8px 20px',
      borderRadius: 999,
      background: CARD,
      border: `2px solid ${LINE}`,
      fontSize: 26,
      fontWeight: 600,
      color: 'var(--osd-text)',
    }}
  >
    <StatusDot color={color} />
    {label}
  </span>
);

/** herdr 視窗框架：標題列 + 分頁列。children 是分頁列底下的內容區。 */
const WindowFrame = ({
  width,
  tabs,
  activeTab = 0,
  tabBadge,
  children,
}: {
  width: number;
  tabs: string[];
  activeTab?: number;
  tabBadge?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div
    style={{
      width,
      borderRadius: 20,
      background: CARD,
      border: `2px solid ${LINE}`,
      boxShadow: '0 24px 60px rgba(28, 25, 23, 0.10), 0 4px 16px rgba(28, 25, 23, 0.06)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}
  >
    {/* 標題列 */}
    <div
      style={{
        height: 44,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '0 20px',
        borderBottom: `1px solid ${LINE}`,
        background: '#fdfbf7',
      }}
    >
      <span style={{ width: 14, height: 14, borderRadius: 999, background: '#ff5f57' }} />
      <span style={{ width: 14, height: 14, borderRadius: 999, background: '#febc2e' }} />
      <span style={{ width: 14, height: 14, borderRadius: 999, background: '#28c840' }} />
      <span style={{ marginLeft: 12, fontSize: 20, fontWeight: 700, color: MUTED }}>Herdr</span>
    </div>
    {/* 分頁列 */}
    <div
      style={{
        height: 52,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '0 16px',
        borderBottom: `1px solid ${LINE}`,
        background: '#fdfbf7',
      }}
    >
      {tabs.map((tab, i) => (
        <span
          key={tab}
          style={{
            padding: '7px 20px',
            borderRadius: 10,
            fontSize: 22,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            background: i === activeTab ? 'var(--osd-accent)' : 'transparent',
            color: i === activeTab ? '#ffffff' : MUTED,
          }}
        >
          {tab}
        </span>
      ))}
      <span
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          border: `2px solid ${LINE}`,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 24,
          color: MUTED,
          fontWeight: 700,
        }}
      >
        +
      </span>
      {tabBadge && <span style={{ marginLeft: 'auto', display: 'inline-flex' }}>{tabBadge}</span>}
    </div>
    {children}
  </div>
);

/** 迷你終端機畫面（用在比喻、安裝頁） */
const TermBox = ({ lines, width = 560 }: { lines: React.ReactNode[]; width?: number }) => (
  <div
    style={{
      width,
      borderRadius: 14,
      background: TERM_BG,
      padding: '24px 28px',
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
    }}
  >
    {lines.map((line, i) => (
      <div
        key={i}
        style={{
          fontFamily: MONO,
          fontSize: 24,
          lineHeight: 1.5,
          color: TERM_FG,
          whiteSpace: 'pre-wrap',
        }}
      >
        {line}
      </div>
    ))}
  </div>
);

// ─── transitions：RISE 為全 deck 預設，封面用 SETTLE ─────────────────────────

const EASE_OUT = 'cubic-bezier(0, 0, 0.2, 1)';
const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)';
const HOLD: Keyframe[] = [{ opacity: 1 }, { opacity: 1 }];

export const transition: SlideTransition = {
  duration: 260,
  exit: { duration: 260, easing: EASE_IN, keyframes: HOLD },
  enter: {
    duration: 260,
    easing: EASE_OUT,
    keyframes: [
      { opacity: 0, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
  },
};

// ─── Page 1：Cover ───────────────────────────────────────────────────────────

const Cover: Page = () => (
  <div
    style={{
      ...fill,
      background: 'var(--osd-bg)',
      color: 'var(--osd-text)',
      display: 'flex',
      alignItems: 'center',
      gap: 80,
      padding: '0 120px',
    }}
  >
    <div style={{ display: 'flex', flexDirection: 'column', gap: 36, flex: '1 1 0' }}>
      <Eyebrow>寫給終端機新手 · HERDR 入門</Eyebrow>
      <h1
        style={{
          fontFamily: 'var(--osd-font-display)',
          fontSize: 112,
          fontWeight: 900,
          lineHeight: 1.08,
          margin: 0,
        }}
      >
        一個視窗，
        <br />
        顧好所有
        <br />
        <span style={{ color: 'var(--osd-accent)' }}>AI 小幫手</span>
      </h1>
      <p style={{ fontSize: 34, lineHeight: 1.6, color: MUTED, margin: 0 }}>
        不用背指令、不用學 tmux。
        <br />
        安裝一個 App，讓每個 AI 小幫手都有自己的房間。
      </p>
      <div style={{ display: 'flex', gap: 16 }}>
        <StatusChip color={GREEN} label="免費 · 開源" />
        <StatusChip color={BLUE} label="macOS / Windows / Linux" />
        <StatusChip color={RED} label="手機也能看" />
      </div>
    </div>
    <div style={{ flex: '0 0 640', display: 'flex', justifyContent: 'center' }}>
      <img
        src={coverPony}
        alt="herdr — herd your coding agents"
        style={{
          width: 640,
          borderRadius: 20,
          border: '2px solid #2a2622',
          boxShadow: '0 24px 60px rgba(28, 25, 23, 0.18)',
        }}
      />
    </div>
  </div>
);

Cover.transition = {
  duration: 280,
  exit: { duration: 280, easing: EASE_IN, keyframes: HOLD },
  enter: {
    duration: 280,
    easing: EASE_OUT,
    keyframes: [
      { opacity: 0, transform: 'translateY(12px)', filter: 'blur(4px)' },
      { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' },
    ],
  },
};

// ─── Page 2：為什麼你該在乎 ──────────────────────────────────────────────────

const PainCard = ({ emoji, title, body }: { emoji: string; title: string; body: string }) => (
  <div
    style={{
      flex: '1 1 0',
      background: CARD,
      border: `2px solid ${LINE}`,
      borderRadius: 'var(--osd-radius)',
      padding: '44px 40px',
      display: 'flex',
      flexDirection: 'column',
      gap: 20,
    }}
  >
    <span style={{ fontSize: 64, lineHeight: 1 }}>{emoji}</span>
    <div style={{ fontFamily: 'var(--osd-font-display)', fontSize: 40, fontWeight: 800 }}>{title}</div>
    <p style={{ fontSize: 30, lineHeight: 1.6, color: MUTED, margin: 0 }}>{body}</p>
  </div>
);

const Why: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>WHY · 痛點</Eyebrow>
      <H2>AI 小幫手很強，但…</H2>
    </div>
    <div style={{ display: 'flex', gap: 32, marginTop: 56 }}>
      <PainCard
        emoji="🌪️"
        title="視窗爆炸"
        body="請了三個小幫手，螢幕上就三個視窗在跳，切來切去愈來愈亂。"
      />
      <PainCard
        emoji="🔎"
        title="誰好了沒？"
        body="要一格一格點開每個視窗，才知道誰做完了、誰卡住等你回話。"
      />
      <PainCard
        emoji="🫥"
        title="一關就斷"
        body="視窗不小心關掉，工作就跟著消失，一切重來。"
      />
    </div>
    <div
      style={{
        marginTop: 56,
        padding: '30px 40px',
        borderRadius: 'var(--osd-radius)',
        background: 'var(--osd-accent)',
        color: '#ffffff',
        fontSize: 34,
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
      }}
    >
      這三件事，herdr 一次解決 →
    </div>
    <Footer />
  </div>
);

// ─── Page 3：Terminal 30 秒 ──────────────────────────────────────────────────

const ConceptCard = ({ icon, term, mean, body, children }: {
  icon: string;
  term: string;
  mean: string;
  body: string;
  children?: React.ReactNode;
}) => (
  <div
    style={{
      flex: '1 1 0',
      background: CARD,
      border: `2px solid ${LINE}`,
      borderRadius: 'var(--osd-radius)',
      padding: '40px 44px',
      display: 'flex',
      flexDirection: 'column',
      gap: 18,
    }}
  >
    <span style={{ fontSize: 30, fontWeight: 800, color: 'var(--osd-accent)', fontFamily: MONO }}>{icon}</span>
    <div style={{ fontFamily: 'var(--osd-font-display)', fontSize: 42, fontWeight: 800 }}>
      {term} <span style={{ color: 'var(--osd-accent)' }}>= {mean}</span>
    </div>
    <p style={{ fontSize: 28, lineHeight: 1.6, color: MUTED, margin: 0 }}>{body}</p>
    {children}
  </div>
);

const Terminal30: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>TERMINAL · 30 秒講完</Eyebrow>
      <H2>Terminal 是什麼？</H2>
    </div>
    <div style={{ display: 'flex', gap: 32, marginTop: 48 }}>
      <ConceptCard
        icon=">_"
        term="Terminal"
        mean="文字對話視窗"
        body="你打字下指令，電腦用文字回答。就這麼簡單——它只是一個聊天視窗，聊的對象是電腦。"
      >
        <TermBox
          width={520}
          lines={[
            <span key="a"><span style={{ color: GREEN }}>$</span> 你好</span>,
            <span key="b" style={{ color: GRAY }}>你好！今天要我幫什麼忙？</span>,
            <span key="c"><span style={{ color: GREEN }}>$</span> <span style={{ color: 'var(--osd-accent)' }}>▊</span></span>,
          ]}
        />
      </ConceptCard>
      <ConceptCard
        icon="▦"
        term="Multiplexer"
        mean="分身術"
        body="一個視窗，變出好幾塊獨立畫面，各自跑各自的事，互不打擾。herdr 就是幫 AI 小幫手變分身的那位。"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
          <div style={{ height: 64, borderRadius: 10, border: `2px solid ${LINE}`, background: '#fdfbf7' }} />
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ height: 64, flex: 1, borderRadius: 10, border: `2px solid ${LINE}`, background: '#fdfbf7' }} />
            <div style={{ height: 64, flex: 1, borderRadius: 10, border: `2px solid ${LINE}`, background: '#fdfbf7' }} />
          </div>
        </div>
      </ConceptCard>
    </div>
    <div style={{ marginTop: 48, fontSize: 32, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 16 }}>
      <span style={{ color: GREEN, fontSize: 36 }}>✓</span>
      好消息：herdr 把「幾乎不用打指令」變成預設——滑鼠點一點就好。
    </div>
    <Footer />
  </div>
);

// ─── Page 4：herdr 是什麼 ────────────────────────────────────────────────────

const FactCard = ({ big, small }: { big: string; small: string }) => (
  <div
    style={{
      background: CARD,
      border: `2px solid ${LINE}`,
      borderRadius: 'var(--osd-radius)',
      padding: '36px 40px',
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
    }}
  >
    <div style={{ fontFamily: 'var(--osd-font-display)', fontSize: 38, fontWeight: 800, color: 'var(--osd-accent)' }}>
      {big}
    </div>
    <div style={{ fontSize: 27, lineHeight: 1.5, color: MUTED }}>{small}</div>
  </div>
);

const WhatIsHerdr: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>HERDR</Eyebrow>
      <H2>
        herdr <span style={{ color: 'var(--osd-accent)' }}>=</span> AI 小幫手的公寓
      </H2>
    </div>
    <p style={{ fontSize: 36, lineHeight: 1.6, marginTop: 44, maxWidth: 1500, margin: '44px 0 0' }}>
      一個 App，讓所有 coding agent——
      <span style={{ fontFamily: MONO, fontWeight: 700 }}>claude</span>、
      <span style={{ fontFamily: MONO, fontWeight: 700 }}>codex</span>、
      <span style={{ fontFamily: MONO, fontWeight: 700 }}>opencode</span>
      ……全部住在一起：每個人有房間、有門牌，你隨時巡房。
    </p>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, marginTop: 52 }}>
      <FactCard big="免費 · 開源" small="Apache 2.0 授權，沒有訂閱、沒有付費牆。" />
      <FactCard big="一個小程式" small="用 Rust 寫成，不裝一堆東西、不吃資源，App 會自己更新。" />
      <FactCard big="到處都能用" small="macOS、Windows、Linux，還有 iPhone / iPad / Android 可以遠端看狀態。" />
      <FactCard big="認得 21 種 agent" small="Claude Code、Codex、OpenCode……不用改用法，住進來就自動幫你盯著。" />
    </div>
    <Footer />
  </div>
);

// ─── Page 5：三個核心概念 ────────────────────────────────────────────────────

const MiniDiagram = ({ children }: { children: React.ReactNode }) => (
  <div style={{ height: 150, display: 'flex', alignItems: 'flex-end', gap: 10 }}>{children}</div>
);

const Concept3Card = ({ term, en, mean, body, diagram }: {
  term: string;
  en: string;
  mean: string;
  body: string;
  diagram: React.ReactNode;
}) => (
  <div
    style={{
      flex: '1 1 0',
      background: CARD,
      border: `2px solid ${LINE}`,
      borderRadius: 'var(--osd-radius)',
      padding: '40px 40px 44px',
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
    }}
  >
    <MiniDiagram>{diagram}</MiniDiagram>
    <div style={{ fontFamily: 'var(--osd-font-display)', fontSize: 42, fontWeight: 800 }}>
      {term} <span style={{ fontSize: 28, color: MUTED, fontWeight: 700 }}>{en}</span>
    </div>
    <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--osd-accent)' }}>＝ {mean}</div>
    <p style={{ fontSize: 27, lineHeight: 1.6, color: MUTED, margin: 0 }}>{body}</p>
  </div>
);

const CoreConcepts: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>概念 · 三個就夠</Eyebrow>
      <H2>空間、分頁、分割</H2>
    </div>
    <div style={{ display: 'flex', gap: 32, marginTop: 56 }}>
      <Concept3Card
        term="空間"
        en="Space"
        mean="書桌"
        body="一個專案一張書桌。書桌上所有分頁、所有小幫手，都是這個專案的。"
        diagram={
          <>
            <div style={{ width: 110, height: 96, borderRadius: 12, background: 'var(--osd-accent)', opacity: 0.9 }} />
            <div style={{ width: 90, height: 66, borderRadius: 12, background: LINE }} />
            <div style={{ width: 90, height: 52, borderRadius: 12, background: LINE }} />
          </>
        }
      />
      <Concept3Card
        term="分頁"
        en="Tab"
        mean="瀏覽器分頁"
        body="一個任務一個分頁：寫文章一頁、跑測試一頁，互不干擾，點一下就切換。"
        diagram={
          <>
            <div style={{ width: 96, height: 60, borderRadius: '12px 12px 0 0', background: 'var(--osd-accent)' }} />
            <div style={{ width: 96, height: 44, borderRadius: '12px 12px 0 0', background: LINE }} />
            <div style={{ width: 96, height: 44, borderRadius: '12px 12px 0 0', background: LINE }} />
          </>
        }
      />
      <Concept3Card
        term="分割"
        en="Pane"
        mean="把畫面切成兩半"
        body="同一個分頁裡左右（或上下）並排兩塊畫面，一邊跑工作、一邊看結果。"
        diagram={
          <div style={{ width: 190, height: 96, borderRadius: 12, border: '3px solid var(--osd-accent)', display: 'flex', overflow: 'hidden' }}>
            <div style={{ flex: 1, borderRight: '3px solid var(--osd-accent)' }} />
            <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column' }}>
              <div style={{ flex: 1, borderBottom: '3px solid var(--osd-accent)' }} />
              <div style={{ flex: 1 }} />
            </div>
          </div>
        }
      />
    </div>
    <div style={{ marginTop: 52, fontSize: 30, color: MUTED, fontWeight: 600 }}>
      就這三個——herdr 的世界觀到此結束，剩下的都是點滑鼠。
    </div>
    <Footer />
  </div>
);

// ─── Page 6：安裝三步驟 ──────────────────────────────────────────────────────

const StepRow = ({ n, title, children, cmd }: {
  n: number;
  title: string;
  children?: React.ReactNode;
  cmd?: string;
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 32,
      background: CARD,
      border: `2px solid ${LINE}`,
      borderRadius: 'var(--osd-radius)',
      padding: '28px 40px',
    }}
  >
    <span
      style={{
        width: 72,
        height: 72,
        borderRadius: 999,
        background: 'var(--osd-accent)',
        color: '#ffffff',
        fontSize: 40,
        fontWeight: 800,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {n}
    </span>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
      <div style={{ fontSize: 34, fontWeight: 800, fontFamily: 'var(--osd-font-display)' }}>{title}</div>
      {children && <div style={{ fontSize: 26, color: MUTED, lineHeight: 1.5 }}>{children}</div>}
    </div>
    {cmd && (
      <div
        style={{
          background: TERM_BG,
          borderRadius: 12,
          padding: '16px 24px',
          fontFamily: MONO,
          fontSize: 25,
          color: TERM_FG,
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ color: GREEN }}>$ </span>
        {cmd}
      </div>
    )}
  </div>
);

const Install: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>安裝 · 3 步</Eyebrow>
      <H2>三步裝好（macOS）</H2>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 48 }}>
      <StepRow n={1} title="打開「終端機」App，貼上這行，按 Enter" cmd="brew install --cask herdr-app">
        沒有 Homebrew？直接到 <span style={{ fontFamily: MONO, color: 'var(--osd-text)' }}>herdr.dev/download</span> 下載
        .dmg，拖進「應用程式」也可以。
      </StepRow>
      <StepRow n={2} title="到「應用程式」資料夾，打開 Herdr">
        第一次打開如果系統問「確定要開嗎」，按「打開」就對了。
      </StepRow>
      <StepRow n={3} title="按分頁列的「＋」，選 Claude Code 或任何 agent">
        選完它就住進來了，直接用平常的方式跟它說話。
      </StepRow>
    </div>
    <div style={{ marginTop: 40, fontSize: 26, color: MUTED }}>
      用 Windows 或 Linux？官網同頁面都有安裝檔，一樣是一行解決。
    </div>
    <Footer />
  </div>
);

// ─── Page 7：第一次啟動（大型導覽 mock）──────────────────────────────────────

const Callout = ({ n, color }: { n: number; color: string }) => (
  <span
    style={{
      width: 40,
      height: 40,
      borderRadius: 999,
      background: color,
      color: '#ffffff',
      fontSize: 24,
      fontWeight: 800,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    {n}
  </span>
);

const Legend = ({ n, color, label }: { n: number; color: string; label: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 27, fontWeight: 600 }}>
    <Callout n={n} color={color} />
    {label}
  </div>
);

const FirstRun: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 130px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>導覽 · 第一次啟動</Eyebrow>
      <H2>打開來長這樣</H2>
    </div>
    <div style={{ display: 'flex', gap: 48, marginTop: 40, alignItems: 'flex-start' }}>
      <WindowFrame width={1080} tabs={['寫文章', '跑測試']} tabBadge={<Callout n={2} color={GREEN} />}>
        <div style={{ display: 'flex', height: 430 }}>
          {/* 側欄：空間 + agent 燈號 */}
          <div
            style={{
              width: 300,
              borderRight: `1px solid ${LINE}`,
              background: '#fdfbf7',
              padding: '20px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.12em', color: MUTED }}>SPACES</span>
              <Callout n={1} color={BLUE} />
            </div>
            <div style={{ padding: '10px 14px', borderRadius: 10, background: 'var(--osd-accent)', color: '#ffffff', fontSize: 22, fontWeight: 700 }}>
              learning-records
            </div>
            <div style={{ padding: '10px 14px', fontSize: 22, fontWeight: 600, color: MUTED }}>side-projects</div>
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.12em', color: MUTED, marginTop: 14 }}>AGENTS</div>
            {[
              { name: 'claude', state: '工作中', color: GREEN },
              { name: 'codex', state: '等你回覆', color: RED },
              { name: 'opencode', state: '完成', color: BLUE },
              { name: 'shell', state: '閒置', color: GRAY },
            ].map((row) => (
              <div key={row.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 14px' }}>
                <StatusDot color={row.color} />
                <span style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, flex: 1 }}>{row.name}</span>
                <span style={{ fontSize: 19, color: row.color, fontWeight: 600 }}>{row.state}</span>
              </div>
            ))}
          </div>
          {/* 主畫面：agent 對話 */}
          <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column', gap: 16, background: '#ffffff' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ background: '#fdf0e6', borderRadius: '16px 16px 4px 16px', padding: '14px 20px', fontSize: 23, maxWidth: 480 }}>
                幫我把 README 翻成英文，翻完跟我說
              </div>
            </div>
            <div style={{ display: 'flex' }}>
              <div style={{ background: '#f4f1ea', borderRadius: '16px 16px 16px 4px', padding: '14px 20px', fontSize: 23, maxWidth: 560, color: 'var(--osd-text)' }}>
                好的，翻譯完成 ✓ 全文已寫回 README.en.md
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto', border: `2px solid ${LINE}`, borderRadius: 12, padding: '12px 18px' }}>
              <span style={{ color: MUTED, fontSize: 22 }}>跟 claude 說一句話…</span>
              <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 22, color: 'var(--osd-accent)' }}>▊</span>
            </div>
          </div>
          {/* 燈號說明 */}
          <div style={{ width: 210, borderLeft: `1px solid ${LINE}`, padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.12em', color: MUTED }}>燈號</span>
              <Callout n={3} color={RED} />
            </div>
            {[
              { color: GREEN, label: '工作中' },
              { color: RED, label: '等你回覆' },
              { color: BLUE, label: '完成了' },
              { color: GRAY, label: '閒置' },
            ].map((row) => (
              <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 21, fontWeight: 600 }}>
                <StatusDot color={row.color} />
                <span>{row.label}</span>
              </div>
            ))}
          </div>
        </div>
      </WindowFrame>
      {/* 圖例 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 26, paddingTop: 24 }}>
        <Legend n={1} color={BLUE} label="書桌（Space）：一個專案一間房" />
        <Legend n={2} color={GREEN} label="分頁（Tab）：一個任務一個分頁" />
        <Legend n={3} color={RED} label="燈號：紅燈＝有人在等你回話" />
        <div style={{ fontSize: 26, color: MUTED, lineHeight: 1.6, maxWidth: 420, paddingTop: 8 }}>
          整個畫面都能用滑鼠點：點分頁切換、拖邊框分割、右鍵有選單。
        </div>
      </div>
    </div>
    <Footer />
  </div>
);

// ─── Page 8：日常怎麼用 ──────────────────────────────────────────────────────

const FlowCard = ({ n, title, body }: { n: number; title: string; body: string }) => (
  <div
    style={{
      flex: '1 1 0',
      background: CARD,
      border: `2px solid ${LINE}`,
      borderRadius: 'var(--osd-radius)',
      padding: '40px 36px',
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
    }}
  >
    <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--osd-accent)', letterSpacing: '0.1em' }}>
      STEP {n}
    </span>
    <div style={{ fontFamily: 'var(--osd-font-display)', fontSize: 38, fontWeight: 800 }}>{title}</div>
    <p style={{ fontSize: 27, lineHeight: 1.6, color: MUTED, margin: 0 }}>{body}</p>
  </div>
);

const Daily: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>日常 · 流程</Eyebrow>
      <H2>日常就是三個動作</H2>
    </div>
    <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginTop: 56 }}>
      <FlowCard n={1} title="開分頁，交代任務" body="按「＋」開一個分頁，跟小幫手說要做什麼，跟平常聊天一樣。" />
      <span style={{ fontSize: 48, color: MUTED }}>→</span>
      <FlowCard n={2} title="去忙別的" body="燈號幫你盯進度：綠燈工作中、紅燈等你、藍燈完成。不用一直看。" />
      <span style={{ fontSize: 48, color: MUTED }}>→</span>
      <FlowCard n={3} title="回來收結果" body="看到燈號變了再回來，結果都在分頁裡等你。" />
    </div>
    <div
      style={{
        marginTop: 60,
        padding: '32px 40px',
        borderRadius: 'var(--osd-radius)',
        background: '#fdf0e6',
        border: '2px solid #f5d5b8',
        display: 'flex',
        alignItems: 'center',
        gap: 24,
      }}
    >
      <span style={{ fontSize: 44 }}>💡</span>
      <span style={{ fontSize: 30, lineHeight: 1.6, fontWeight: 600 }}>
        小知識：小幫手不是住在視窗裡，是住在一個背景小 server。
        <span style={{ color: 'var(--osd-accent)' }}>視窗關了、筆電蓋上，工作都還在跑。</span>
      </span>
    </div>
    <Footer />
  </div>
);

// ─── Page 9：新手恐懼 Q&A ────────────────────────────────────────────────────

const QACard = ({ q, a }: { q: string; a: string }) => (
  <div
    style={{
      background: CARD,
      border: `2px solid ${LINE}`,
      borderRadius: 'var(--osd-radius)',
      padding: '36px 40px',
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
    }}
  >
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <span style={{ fontSize: 30, fontWeight: 800, color: 'var(--osd-accent)' }}>Q</span>
      <span style={{ fontFamily: 'var(--osd-font-display)', fontSize: 33, fontWeight: 800, lineHeight: 1.3 }}>{q}</span>
    </div>
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <span style={{ fontSize: 30, fontWeight: 800, color: GREEN }}>A</span>
      <span style={{ fontSize: 27, lineHeight: 1.6, color: MUTED }}>{a}</span>
    </div>
  </div>
);

const QNA: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>Q&amp;A · 新手最常問</Eyebrow>
      <H2>四個最常問的</H2>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, marginTop: 48 }}>
      <QACard q="我完全不懂指令，真的可以嗎？" a="可以。滑鼠點、拖、右鍵，全都通。指令是選配，不是門票。" />
      <QACard q="要背一堆快捷鍵嗎？" a="App 版不用。快捷鍵是 terminal 版（TUI）的事，那是進階玩法。" />
      <QACard q="真的免費嗎？" a="免費、開源（Apache 2.0）。agent 本身的帳號費用跟平常一樣，herdr 不多收。" />
      <QACard q="視窗不小心關了怎麼辦？" a="沒事。工作在背景照跑，重開 Herdr 一切都在原位。" />
    </div>
    <Footer />
  </div>
);

// ─── Page 10：Takeaways ──────────────────────────────────────────────────────

const TakeRow = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
    <span
      style={{
        width: 64,
        height: 64,
        borderRadius: 999,
        border: '3px solid var(--osd-accent)',
        color: 'var(--osd-accent)',
        fontSize: 34,
        fontWeight: 800,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {n}
    </span>
    <span style={{ fontFamily: 'var(--osd-font-display)', fontSize: 44, fontWeight: 800 }}>{children}</span>
  </div>
);

const Takeaways: Page = () => (
  <div style={{ ...fill, background: 'var(--osd-bg)', color: 'var(--osd-text)', padding: '96px 120px 120px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>收工 · 帶走三句話</Eyebrow>
      <H2>記住這三句</H2>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 36, marginTop: 60 }}>
      <TakeRow n={1}>
        herdr 是 AI 小幫手的公寓——<span style={{ color: 'var(--osd-accent)' }}>一個視窗，全部顧好</span>
      </TakeRow>
      <TakeRow n={2}>
        燈號告訴你<span style={{ color: 'var(--osd-accent)' }}>誰需要你</span>，不用一格一格找
      </TakeRow>
      <TakeRow n={3}>
        視窗關了，<span style={{ color: 'var(--osd-accent)' }}>工作還在跑</span>
      </TakeRow>
    </div>
    <div
      style={{
        marginTop: 64,
        padding: '30px 40px',
        borderRadius: 'var(--osd-radius)',
        background: CARD,
        border: `2px solid ${LINE}`,
        display: 'flex',
        alignItems: 'center',
        gap: 28,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 24, fontWeight: 700, color: MUTED, letterSpacing: '0.1em' }}>今天就裝</span>
        <span style={{ fontFamily: MONO, fontSize: 27, fontWeight: 700 }}>
          <span style={{ color: GREEN }}>$ </span>brew install --cask herdr-app
        </span>
      </div>
      <div style={{ marginLeft: 'auto', fontSize: 27, color: MUTED, textAlign: 'right', lineHeight: 1.5 }}>
        想看進階玩法（TUI、多台機器、agent 互相叫用）？
        <br />
        <span style={{ color: 'var(--osd-text)', fontWeight: 700 }}>鐵人賽 Day 28〈herdr〉→</span>
      </div>
    </div>
    <Footer />
  </div>
);

// ─── export ──────────────────────────────────────────────────────────────────

export const meta: SlideMeta = {
  title: 'herdr for beginners：一個視窗顧好所有 AI 小幫手',
  description: '寫給終端機新手的 herdr 入門——不用背指令，裝一個 App 就開工',
  createdAt: '2026-11-27T12:32:55.606Z',
};

export default [Cover, Why, Terminal30, WhatIsHerdr, CoreConcepts, Install, FirstRun, Daily, QNA, Takeaways] satisfies Page[];
