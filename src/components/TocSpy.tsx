"use client";

import { useEffect, useState } from "react";

/** "On this page": the link to the section being read turns blue and grows a little. Without script: plain links. */
export function TocSpy({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState<string>();

  useEffect(() => {
    let frame = 0;
    const pick = () => {
      frame = 0;
      // the section being read is the last one whose heading has passed the top third of the screen
      let id: string | undefined;
      for (const i of items) {
        const el = document.getElementById(i.id);
        if (el && el.getBoundingClientRect().top <= innerHeight / 3) id = i.id;
      }
      // a short last section never reaches the top third: at the bottom of the page it is the one being read
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) id = items.at(-1)?.id;
      setActive(id);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(pick); };
    pick();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <ul>
      {items.map((i) => (
        <li key={i.id}><a href={`#${i.id}`} aria-current={i.id === active ? "location" : undefined}>{i.label}</a></li>
      ))}
    </ul>
  );
}
