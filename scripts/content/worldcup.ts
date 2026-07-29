/**
 * Content for the flagship demo document: the story of the 2026 World Cup.
 *
 * Every fact here was verified against reporting of the tournament rather than
 * written from memory. It is long, densely factual, and spreads specific
 * numbers, names and dates across distant sections — which is exactly what
 * makes it a good demonstration: retrieval has to genuinely locate a passage
 * rather than return the only chunk in the document.
 */
import type { Section } from './handbook'

export const WORLDCUP_TITLE =
  'The 2026 World Cup: The Complete Story'

export const WORLDCUP_SUBTITLE = 'A sample document'

export const WORLDCUP_SECTIONS: Section[] = [
  {
    heading: '1. How it ended',
    paragraphs: [
      'Spain beat Argentina 1–0 after extra time at MetLife Stadium in East Rutherford, New Jersey on 19 July 2026 to win the World Cup for the second time in their history. The only goal came in extra time from Ferran Torres, who had entered the match as a substitute.',
      'It was a final that turned on fine margins and finished in chaos. Argentina, the defending champions, had Enzo Fernández sent off in the 93rd minute for a challenge that sent the young Spanish defender Pau Cubarsí flying, and played the closing stages a man short.',
      'Victory made Spain the first nation to hold the men’s and women’s World Cups at the same time. They also became the first team to win the tournament having conceded only a single goal across the entire competition — a defensive record no previous champion has matched.',
      'England finished third, beating France in the third-place play-off in Miami. It was England’s best World Cup finish since 1966 in terms of final placing, and their first podium finish at the tournament in sixty years.',
    ],
  },
  {
    heading: '2. The shape of the tournament',
    paragraphs: [
      'This was the first World Cup contested by 48 teams and the first staged across three countries — Canada, Mexico and the United States. It ran from the opening match on 11 June to the final on 19 July 2026, across 16 host cities and 104 matches, making it comfortably the largest edition ever held.',
      'The expansion forced a structural redesign. Teams were drawn into 12 groups of four, with the top two from each group and the eight best third-placed teams advancing into a Round of 32 — a knockout round that had never previously existed. The winners would play up to eight matches on the way to the trophy rather than the traditional seven.',
      'For the first time in the history of the competition, the four highest-ranked teams in the world — Argentina, Spain, France and England — all reached the semi-finals. For a tournament that has traded on chaos for a century, the closing weekend was conspicuously orderly.',
      'The route there was anything but. The expanded group stage rewarded organisation over reputation, and several of the game’s traditional powers found that a single flat afternoon was now enough to end them.',
    ],
  },
  {
    heading: '3. Cape Verde: the story of the tournament',
    paragraphs: [
      'No team captured the tournament like Cape Verde. An archipelago of roughly half a million people, appearing at their first World Cup, they were the smallest nation ever to reach the knockout stage of the competition.',
      'They had qualified in October 2025 by beating Eswatini 3–0, becoming the second-smallest nation ever to reach a World Cup finals at all. Almost nobody expected the story to continue past the group stage.',
      'They did it without winning a match. Drawn in Group H alongside Spain, Uruguay and Saudi Arabia, the Blue Sharks drew all three: 0–0 with Spain in Atlanta, 2–2 with Uruguay, and 0–0 with Saudi Arabia. Three points, three clean sheets in two of them, and second place in the group.',
      'The goalless draw with Spain in their opening match was the shock of the group stage. The eventual world champions, who would concede only one goal in the entire tournament, could not break down a side ranked far below them and playing in the competition for the very first time.',
      'Against Uruguay, Kevin Pina and Hélio Varela scored the goals that earned a 2–2 draw and effectively secured qualification. Cape Verde became the first debutant nation to reach the knockout rounds since Slovakia in 2010.',
      'Their reward was Argentina in the Round of 32 — the defending champions, and the end of the road. But the achievement stood on its own: a nation with fewer people than Sheffield had gone to a World Cup and got out of its group.',
    ],
  },
  {
    heading: '4. England: closer than ever, and still short',
    paragraphs: [
      'England, under Thomas Tuchel, reached the semi-finals and lost 2–1 to Argentina in a match they led and arguably deserved to win. Anthony Gordon put England ahead. Late goals from Enzo Fernández and Lautaro Martínez turned it around.',
      'Tuchel was criticised heavily afterwards for defensive substitutions made while England were in front — a familiar accusation for England managers at major tournaments, and one he rejected. "At the moment, no regrets," he said. "The team gave everything and we were very, very close. We deserved to be up 1–0. We played one of our better matches — maybe our best. The team was top. We couldn’t bring it over the line."',
      'He was blunter about what the defeat left behind, describing it as a "scar that England carry now", and conceded there remained a gap to close on the very best nations.',
      'Tuchel was equally blunt about the third-place play-off itself, a fixture few players want. England won it against France in Miami, finishing third — their highest World Cup placing since winning the tournament in 1966.',
    ],
  },
  {
    heading: '5. The players who delivered',
    paragraphs: [
      'Kylian Mbappé won the Golden Boot with 10 goals, becoming the first player to win the award at more than one World Cup and, in the process, the all-time leading goalscorer in the history of the competition. France fell in the semi-finals and lost the third-place match, but Mbappé finished the tournament as its defining attacking figure.',
      'Rodri won the Golden Ball as the tournament’s outstanding player — a midfielder rather than a forward, in a Spain side built on control rather than spectacle. His teammate Unai Simón won the Golden Glove, the natural consequence of a team that conceded once in seven matches.',
      'Pau Cubarsí took the Young Player Award, having been at the centre of the final’s decisive moment when Enzo Fernández’s challenge on him produced the red card that shaped extra time.',
      'Lionel Messi, Erling Haaland and Harry Kane all had tournaments that lived up to their reputations, in a competition where a striking number of comparable names did not.',
    ],
  },
  {
    heading: '6. The players who did not',
    paragraphs: [
      'Cristiano Ronaldo’s international career ended in anticlimax as Portugal went out early. His diminished influence became the headline explanation for their failure, although several other senior Portuguese players fell well short of what was expected of them.',
      'Bruno Fernandes was faulted for a lack of creative output. Federico Valverde’s tournament was marked by fatigue and reported disharmony in the Uruguay camp. Son Heung-min struggled in front of goal. Manuel Neuer made costly errors. Christian Pulisic’s tournament was disrupted by ill-timed injury.',
      'The pattern was less about any single player and more about a tournament in which reputation counted for very little. Teams that pressed, organised and defended their box outperformed teams that relied on individuals to settle matches.',
    ],
  },
  {
    heading: '7. The fallen giants',
    paragraphs: [
      'Germany went out on penalties to Paraguay, the first time in their history that Germany have lost a World Cup match in a shootout. It extended a remarkable run: Germany have not won a knockout match at a World Cup since lifting the trophy in 2014.',
      'Brazil arrived under Carlo Ancelotti as genuine contenders and left in the Round of 16, beaten by Norway. The recurring diagnosis was a midfield that could not dictate matches against elite opposition — a weakness visible as early as their opening fixture against Morocco and fatal by the knockout rounds.',
      'Portugal exited early. The United States, playing at home, endured a tournament defined less by their football than by the controversy surrounding it.',
    ],
  },
  {
    heading: '8. A tournament of red cards',
    paragraphs: [
      'The 2026 World Cup will be remembered as much for its officiating as its football. In one stretch of 27 matches across seven days, referees issued more red cards than were shown in the entirety of either the 2018 or the 2022 World Cup.',
      'Folarin Balogun scored the United States’ opening goal against Bosnia and Herzegovina in the Round of 32, then was sent off in the 64th minute after a review found he had stepped on a defender’s ankle.',
      'Paraguay’s Miguel Almirón was dismissed for covering his mouth while speaking to a Turkish opponent — the first sending-off under a newly introduced rule, and one of the stranger red cards in World Cup history.',
      'In the Round of 32, Croatia appeared to have equalised against Portugal in stoppage time, only for the goal to be ruled out by a VAR offside decision determined by a microchip in the ball. The technology was correct and the outcome was still furiously disputed.',
    ],
  },
  {
    heading: '9. The moments that embarrassed the tournament',
    paragraphs: [
      'The most serious controversy was not a footballing one. After Folarin Balogun’s dismissal, President Donald Trump telephoned the FIFA President, Gianni Infantino, to request that the red card be reviewed — an intervention by a head of state in the officiating of a match involving the host nation’s team.',
      'Separately, the Somalian referee Omar Artan was denied entry to the United States amid the administration’s immigration restrictions, and so was unable to take up his appointment at the tournament he had been selected to officiate.',
      'For a competition sold on being the largest and most inclusive in history, both episodes sat badly, and both generated more column inches than most of the football.',
    ],
  },
  {
    heading: '10. The numbers',
    paragraphs: [
      'Just under 7 million spectators attended matches, surpassing the 1994 World Cup — also held in the United States — as the best-attended tournament ever staged.',
      'Matches averaged 2.96 goals, the highest rate at a World Cup since 1970. The expanded 48-team format had been widely predicted to dilute the quality of the football; on the evidence of the goals, it did not.',
      'Spain conceded one goal in seven matches. Mbappé scored 10 in France’s six. Cape Verde, a nation of roughly half a million people, conceded two goals in three group matches against Spain, Uruguay and Saudi Arabia.',
      'Four teams made their World Cup debuts: Cape Verde, Curaçao, Jordan and Uzbekistan. Only one of them reached the knockout stage.',
      'The tournament ran to 104 matches across 16 cities and three countries, from 11 June to 19 July — 40 more matches than the 64 played at Qatar 2022.',
    ],
  },
  {
    heading: '11. What the tournament said',
    paragraphs: [
      'The 2026 World Cup answered its central question — whether 48 teams would dilute the competition — with a fairly emphatic no. The goals went up. The attendances broke records. A debutant nation of half a million people reached the knockout rounds and the four best teams in the world still reached the semi-finals.',
      'What it exposed instead was a widening gap between organisation and reputation. Germany, Brazil and Portugal all left early, each undone less by a lack of talent than by a lack of control. Spain won it by conceding once.',
      'And it produced the two stories every tournament needs: a champion that was undeniably the best team, and an underdog nobody will forget. Cape Verde did not win a single match. They will be remembered longer than most teams who did.',
    ],
  },
]
