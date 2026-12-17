"use client";

import Image from "next/image";
import { GameIcon } from "./game-icon";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ManualSheet } from "./manual-sheet";
import { useGame } from "./store";
import { asset, BASE } from '@/lib/asset'

export function IntroScreen() {
  const { dispatch, saved, clearSave } = useGame();
  const [manual, setManual] = useState(false);
  const [pontos, setPontos] = useState<4 | 5>(4);
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [audible, setAudible] = useState(false);

  useEffect(() => {
    const video = film.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.muted = true;
    void video.play().catch(() => {});
  }, []);

  function stopOpening() {
    const video = film.current;
    if (video) {
      video.pause();
      video.muted = true;
      video.currentTime = 0;
    }
    setPlaying(false);
    setAudible(false);
  }

  function hearOpening() {
    const video = film.current;
    if (!video) return;
    if (playing && audible) {
      video.muted = true;
      setAudible(false);
      return;
    }
    if (video.ended) video.currentTime = 0;
    video.muted = false;
    setAudible(true);
    void video.play().catch(() => {
      video.muted = true;
      setAudible(false);
    });
  }

  return (
    <main className="bg-background relative flex min-h-dvh justify-center overflow-hidden">
      <Image
        src={asset('/images/abertura-ilha.webp')}
        alt=""
        fill
        priority
        aria-hidden="true"
        className="scale-110 object-cover opacity-30 blur-2xl"
        sizes="100vw"
      />
      <div className="relative flex min-h-dvh w-full max-w-[calc(100dvh*9/16)] flex-col justify-end">
        <Image
          src={asset('/images/abertura-ilha.webp')}
          alt="Pequena ilha com palmeiras, uma cabana de palha e um barco na praia, no canto superior direito de um mar escuro ao entardecer"
          fill
          priority
          className="object-cover object-[88%_0%]"
          sizes="(max-width: 1000px) 100vw, 640px"
        />
        <video
          ref={film}
          src={asset('/videos/abertura-ilha-v1.mp4')}
          preload="none"
          playsInline
          aria-hidden="true"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={stopOpening}
          onError={stopOpening}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-[88%_0%] ${playing ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          className="from-background via-background/60 absolute inset-0 bg-gradient-to-t to-transparent to-45%"
          aria-hidden="true"
        />
        <header className="absolute inset-x-0 top-4 z-10 mx-auto flex w-full max-w-md flex-col gap-1 px-5 [text-shadow:0_2px_6px_#071521cc]">
          <p className="text-accent flex items-center gap-2 text-sm font-bold tracking-[0.14em] uppercase">
            <GameIcon name="ancora" size={32} className="h-8 w-8 drop-shadow-[0_1px_3px_#050c13]" />
            Jornada entre ilhas
          </p>
          <h1 className="font-heading text-6xl leading-none font-bold tracking-tight text-balance">
            DERIVA
          </h1>
        </header>
        <div className="relative mx-auto flex w-full max-w-md flex-col gap-5 px-5 pt-[clamp(15rem,38svh,19.5rem)] pb-8">
          <p className="text-foreground/90 text-base leading-relaxed text-pretty">
            Nesta atividade você comanda a tripulação do DERIVA. O último barco se partiu na costa e cinco pessoas chegam à
            Ilha do Recomeço, com suprimentos limitados. Repare o barco, reúna
            provisões, escolha quando zarpar e atravesse um mar que muda.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="min-h-11" onClick={hearOpening}>
              {audible ? "Silenciar abertura" : "Ouvir abertura"}
            </Button>
            {playing && (
              <Button size="sm" variant="outline" className="min-h-11" onClick={stopOpening}>
                Parar vídeo
              </Button>
            )}
          </div>
          <div className="flex flex-col gap-2">
            {saved && (
              <Button
                size="lg"
                className="h-12 w-full text-base"
                onClick={() => dispatch({ type: "RESTORE", state: saved })}
              >
                Continuar a expedição
              </Button>
            )}
            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-muted-foreground mb-1.5 text-xs">Tamanho da travessia (saída e chegada contam como pontos)</legend>
              <div className="grid grid-cols-2 gap-2">
                {([4, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={pontos === n}
                    onClick={() => setPontos(n)}
                    className={`flex h-14 flex-col items-center justify-center rounded-lg border text-sm font-medium shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge),0_8px_14px_#0006] active:translate-y-[3px] ${pontos === n ? 'border-accent bg-accent/20' : 'border-white/20 bg-[linear-gradient(180deg,#ffffff1c,#ffffff06)]'}`}
                  >
                    <span>{n} pontos</span>
                    <span className="text-muted-foreground text-[11px] font-normal">{n - 2} ilhas no meio · cerca de {n === 4 ? '50' : '70'} min</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <Button
              size="lg"
              variant={saved ? "outline" : "default"}
              className="h-12 w-full text-base"
              onClick={() => setManual(true)}
            >
              {saved ? "Modo solo: começar de novo" : "Modo solo: começar a expedição"}
            </Button>
            <p className="text-muted-foreground text-center text-xs">
              Modo solo. Sempre da Ilha do Recomeço ao continente. O mar sorteia as ilhas do meio.
            </p>
            <a
              href={`${BASE}/?tripulacao=1`}
              className="flex h-12 w-full items-center justify-center rounded-lg border border-white/20 bg-[linear-gradient(180deg,#ffffff1c,#ffffff06)] text-base font-medium shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge),0_8px_14px_#0006] active:translate-y-[3px]"
            >
              Modo tripulação
            </a>
            <p className="text-muted-foreground text-center text-xs">
              Modo tripulação. Você e a turma, em barcos de três a cinco pessoas, com o professor.
            </p>
          </div>
        </div>
      </div>
      <ManualSheet
        open={manual}
        onClose={() => {
          setManual(false);
          clearSave();
          dispatch({ type: "NEW_GAME", mode: "solo", points: pontos });
          dispatch({ type: "START" });
        }}
      />
    </main>
  );
}
