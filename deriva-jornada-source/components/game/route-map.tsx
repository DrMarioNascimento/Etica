'use client'

import { islandOf, startOf, isFinalCrossing, stopOf, ISLANDS } from '@/lib/engine/rules'
import { useEffect, useRef, useState } from 'react'
import { useGame } from './store'
import { asset } from '@/lib/asset'

/** Trajetos desenhados sobre a carta da primeira etapa (coordenadas da imagem da carta, 2140 x 2016). Seguem as linhas tracejadas da própria imagem. */
const CARTA_ROTAS = {
  recifes: 'M 560 1380 L 572 1380 L 584 1378 L 595 1376 L 605 1374 L 615 1372 L 624 1370 L 633 1367 L 642 1365 L 650 1362 L 659 1360 L 667 1358 L 676 1356 L 684 1354 L 692 1351 L 700 1349 L 708 1347 L 717 1345 L 725 1343 L 734 1340 L 742 1338 L 751 1335 L 760 1332 L 768 1329 L 777 1326 L 786 1322 L 794 1319 L 803 1315 L 812 1311 L 820 1307 L 828 1303 L 836 1299 L 844 1294 L 852 1289 L 859 1284 L 867 1279 L 874 1273 L 880 1267 L 887 1261 L 893 1255 L 899 1249 L 904 1242 L 910 1235 L 914 1228 L 919 1221 L 924 1213 L 928 1206 L 932 1198 L 936 1190 L 939 1182 L 942 1174 L 946 1165 L 949 1157 L 952 1148 L 955 1140 L 958 1131 L 960 1122 L 963 1114 L 966 1105 L 968 1096 L 971 1087 L 973 1078 L 976 1069 L 979 1061 L 981 1052 L 984 1043 L 987 1034 L 990 1026 L 993 1017 L 996 1009 L 999 1000 L 1003 992 L 1006 984 L 1010 976 L 1014 968 L 1018 960 L 1022 952 L 1026 944 L 1031 936 L 1035 929 L 1040 921 L 1044 914 L 1049 906 L 1054 899 L 1059 892 L 1064 885 L 1070 878 L 1075 871 L 1080 864 L 1086 857 L 1092 850 L 1098 844 L 1103 837 L 1109 831 L 1115 824 L 1121 818 L 1128 812 L 1134 805 L 1140 799 L 1146 793 L 1153 787 L 1159 781 L 1166 775 L 1173 769 L 1179 763 L 1186 757 L 1193 751 L 1200 746 L 1207 740 L 1214 734 L 1221 729 L 1228 723 L 1235 718 L 1242 712 L 1249 707 L 1256 701 L 1264 696 L 1271 691 L 1278 686 L 1286 680 L 1293 675 L 1300 670 L 1308 665 L 1315 660 L 1322 655 L 1330 650 L 1337 645 L 1345 640 L 1352 635 L 1360 630 L 1367 625 L 1374 620 L 1382 615 L 1389 610 L 1396 605 L 1404 600 L 1411 596 L 1418 591 L 1426 586 L 1433 581',
  externa: 'M 490 1243 L 492 1234 L 495 1225 L 498 1216 L 501 1207 L 504 1199 L 508 1190 L 511 1182 L 515 1173 L 518 1165 L 522 1157 L 526 1149 L 530 1141 L 534 1133 L 538 1125 L 542 1117 L 547 1110 L 551 1102 L 556 1095 L 561 1087 L 566 1080 L 570 1073 L 576 1066 L 581 1059 L 586 1052 L 591 1045 L 596 1038 L 602 1032 L 608 1025 L 613 1018 L 619 1012 L 625 1006 L 631 999 L 637 993 L 643 987 L 649 981 L 655 975 L 662 969 L 668 963 L 674 957 L 681 951 L 687 946 L 694 940 L 701 935 L 708 929 L 714 924 L 721 919 L 728 913 L 735 908 L 742 903 L 749 898 L 757 893 L 764 888 L 771 883 L 778 879 L 786 874 L 793 869 L 801 865 L 808 860 L 816 856 L 823 851 L 831 847 L 839 842 L 846 838 L 854 834 L 862 830 L 870 826 L 878 822 L 885 818 L 893 814 L 901 810 L 909 806 L 917 802 L 925 799 L 933 795 L 941 791 L 949 788 L 957 784 L 965 781 L 973 777 L 981 774 L 989 770 L 997 767 L 1005 764 L 1013 760 L 1022 757 L 1030 754 L 1038 750 L 1046 747 L 1054 744 L 1062 740 L 1070 737 L 1078 734 L 1086 730 L 1094 727 L 1102 723 L 1110 720 L 1118 716 L 1126 713 L 1134 709 L 1142 705 L 1150 702 L 1158 698 L 1166 694 L 1174 690 L 1181 686 L 1189 682 L 1197 678 L 1205 674 L 1212 670 L 1220 665 L 1228 661 L 1235 656 L 1243 652 L 1251 647 L 1258 643 L 1266 638 L 1274 634 L 1281 629 L 1289 625 L 1297 621 L 1304 617 L 1312 613 L 1320 609 L 1327 605 L 1335 600 L 1342 596 L 1350 591 L 1357 586 L 1364 580 L 1371 574 L 1379 569 L 1386 565',
} as const

/** Ponto de partida do barco na Ilha do Recomeço. */
const CARTA_PARTIDA = { x: 560, y: 1380 }

const CARTA_FONTE = 'ui-monospace, "JetBrains Mono", "IBM Plex Mono", Menlo, monospace'

function CartaTrajeto() {
  const { state } = useGame()
  const c = state.crossing
  const ilha = islandOf(state)
  const route = c?.route === 'recifes' || c?.route === 'externa' ? c.route : null
  const pathRef = useRef<SVGPathElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const progress = c && c.routeLength ? Math.min(1, c.distance / c.routeLength) : 0

  useEffect(() => {
    const p = pathRef.current
    if (!p) return
    const m = p.getPointAtLength(p.getTotalLength() * progress)
    setPos({ x: m.x, y: m.y })
  }, [progress, route])

  const barco = route && pos ? pos : CARTA_PARTIDA
  const rotulo = {
    fontFamily: CARTA_FONTE,
    fontSize: 46,
    letterSpacing: 3,
    fill: '#e8c58f',
    paintOrder: 'stroke' as const,
    stroke: '#0b1f26',
    strokeWidth: 8,
    strokeLinejoin: 'round' as const,
  }

  return (
    <figure className="bg-card overflow-hidden rounded-2xl border p-2">
      <svg
        viewBox="0 0 2140 2016"
        role="img"
        aria-label={`Carta náutica: da ${startOf(state).name} à ${ilha.name} pela ${route === 'externa' ? 'rota externa' : route === 'recifes' ? 'rota dos recifes' : 'rota ainda não escolhida'}.`}
        className="w-full rounded-xl"
      >
        <image href={asset('/mapa/carta-nova.webp')} x={0} y={0} width={2140} height={2016} />
        <text x={440} y={1682} style={rotulo}>
          {startOf(state).short.toUpperCase()}
        </text>
        <text x={1840} y={450} style={rotulo}>
          {ilha.short.toLocaleUpperCase('pt-BR')}
        </text>
        {ilha.id === 'farol' && (
          <image href={asset('/icons/farol-torre.webp')} x={1690} y={386} width={58} height={150} />
        )}
        {route && (
          <>
            <path
              d={CARTA_ROTAS[route]}
              fill="none"
              stroke="#0b1f26"
              strokeOpacity={0.55}
              strokeWidth={20}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - progress}
              style={{ transition: 'stroke-dashoffset 1.6s ease-in-out' }}
            />
            <path
              ref={pathRef}
              d={CARTA_ROTAS[route]}
              pathLength={1}
              fill="none"
              stroke={route === 'recifes' ? '#F3C787' : '#88D5C5'}
              strokeWidth={11}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={1}
              strokeDashoffset={1 - progress}
              style={{ transition: 'stroke-dashoffset 1.6s ease-in-out' }}
            />
          </>
        )}
        <g style={{ transform: `translate(${barco.x}px, ${barco.y}px)`, transition: 'transform 1.6s ease-in-out' }}>
          <ellipse cx={0} cy={-6} rx={70} ry={12} fill="#04121a" fillOpacity={0.45} />
          <image href={asset('/icons/barco-vela.webp')} x={-80} y={-158} width={160} height={165} />
        </g>
      </svg>
    </figure>
  )
}

function SimpleMap() {
  const { state } = useGame()
  const c = state.crossing
  const direct = 'M 40 110 L 240 70'
  const outer = 'M 40 110 C 90 170, 190 150, 240 70'
  const route = c?.route
  const finalLeg = state.leg === 2 && isFinalCrossing(state)
  const origem = state.leg === 1 ? startOf(state) : finalLeg ? islandOf(state) : (state.route && ISLANDS[state.route[stopOf(state) - 2]]) || islandOf(state)
  const destino = state.leg === 1 || !finalLeg ? islandOf(state) : null
  const progress = c && c.routeLength ? Math.min(1, c.distance / c.routeLength) : 0
  const x = 40 + 200 * progress
  const y =
    route === 'externa' || route === 'aberta'
      ? 110 + (70 - 110) * progress + 40 * Math.sin(Math.PI * progress)
      : 110 - 40 * progress

  return (
    <figure className="bg-card rounded-2xl border p-3">
      <svg
        viewBox="0 0 280 180"
        role="img"
        aria-label={`Mapa da rota: ${state.leg === 1 ? `da ${startOf(state).name} à ${islandOf(state).name}` : `da ${origem.name} ${destino ? `à ${destino.name}` : 'ao continente'}`} pela ${route === 'externa' ? 'rota externa' : route === 'recifes' ? 'rota dos recifes' : route === 'canal' ? 'rota do canal' : route === 'aberta' ? 'rota aberta' : 'rota não escolhida'}.`}
        className="w-full"
      >
        <path d={direct} fill="none" stroke="var(--border)" strokeWidth={2} strokeDasharray="4 4" />
        <path d={outer} fill="none" stroke="var(--border)" strokeWidth={2} strokeDasharray="4 4" />
        {route && (
          <path
            d={route === 'recifes' || route === 'canal' ? direct : outer}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}
        <image
          href={asset(`/icons/${state.leg === 1 ? 'cabana-ilha' : (origem as { icon?: string }).icon ?? 'cabana-ilha'}.webp`)}
          x={16}
          y={86}
          width={48}
          height={48}
          preserveAspectRatio="xMidYMid meet"
        />
        <image
          href={asset(`/icons/${destino ? destino.icon : 'ilhota'}.webp`)}
          x={216}
          y={44}
          width={48}
          height={48}
          preserveAspectRatio="xMidYMid meet"
        />
        {c && <circle cx={x} cy={y} r={6} fill="var(--accent)" />}
        <text x={40} y={146} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          {origem.short}
        </text>
        <text x={240} y={38} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          {destino ? destino.short : 'Continente'}
        </text>
        <text x={140} y={78} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          {state.leg === 1 ? 'recifes' : 'canal'}
        </text>
        <text x={140} y={168} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          {state.leg === 1 ? 'rota externa' : 'rota aberta'}
        </text>
      </svg>
    </figure>
  )
}

export function RouteMap() {
  const { state } = useGame()
  return state.leg === 1 ? <CartaTrajeto /> : <SimpleMap />
}
