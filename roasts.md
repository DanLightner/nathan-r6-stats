# BeastGaming2002 Roast Bank

Sorted by feasibility:

| Tier | What it takes |
|---|---|
| 1. Ready now | Fits Devin's entry format using tokens found in `index.html`. Entries 32–61 need the rotation fix below. |
| 2. Small change | A little extra code or data |
| 3. (complicated - can veto) | New data logic or features |

## Read first

- **Rotation limit:** with `roasts[(dayOfMonth - 1) % roasts.length]`, entries 32–61 never show in the normal rotation. To use all of them, count days from a fixed Eastern-time calendar date instead: `roasts[daysSinceStart % roasts.length]`. Do this before launching the full bank.
- **Holiday pins:** `day` is only the day of the month, so a `25` pin for Christmas runs every month. See Tier 2.
- **"As of" line:** it sits inside the first roast section, but the JSON format has no field for it. `roast.js` needs to keep it when replacing the content.
- **Season vs. lifetime:** the current page calls `{{roast.seasonLosses}}` season losses in one place and lifetime losses in another. These entries treat it as the current season. Check `totals.js` to confirm.
- **Stat assumptions:** the jokes assume overall K/D and Goyo stay bad and the team kill count stays above zero. They don't assume season losses outnumber wins, or compare Montagne kills with deaths.
- **Sentence tokens:** `{{roast.clutchSentence}}` always follows "the record is". `{{roast.tkSentence}}` always stands alone. This matches how the current page uses them.

---

# Tier 1: Ready now

61 full entries. Each has a heading, paragraphs, a list title and list items. Array order is the rotation order, and none needs a `day` pin.

## 1. Nature Documentary

**Heading:** The Majestic BeastGaming2002

**Paragraphs**
- Here in the wild, we observe a creature with a <b>{{roast.kd}} K/D</b>. Nature has no explanation for how it has survived this long. Mostly, it hasn't.
- Lifetime sightings: <b>{{roast.kills}} kills</b> and <b>{{roast.deaths}} deaths</b>. Scientists classify him as prey.
- First deaths recorded: <b>{{roast.firstDeaths}}</b>. He leaves the herd early so the predators don't have to look.
- Observe how he approaches danger: directly, loudly and without a plan. Other species call this being lunch.
- The rest of the herd has adapted. They now travel as four and treat the fifth as folklore.
- Our camera crew tried to film him thriving. After a long wait, they switched to something more common, like a unicorn.

**List title:** Field notes
- <b>Habitat:</b> the floor, near the entrance.
- <b>Migration:</b> from spawn to spectator, often without stopping.
- <b>Conservation status:</b> {{roast.hours}} hours in and, regrettably, still thriving.
- <b>Mating call:</b> "I had him," usually heard from the floor.

## 2. Performance Review

**Heading:** Annual Performance Review: BeastGaming2002

**Paragraphs**
- The employee has logged <b>{{roast.hours}} hours</b>. Management would like to know what he was doing during them.
- His K/D is <b>{{roast.kd}}</b>. "Meets expectations" was considered, but only after we lowered them twice.
- {{season.name}} ranked: wins <b>{{roast.seasonWins}}</b>, losses <b>{{roast.seasonLosses}}</b>. HR has asked that we stop calling any of this a career.
- His self-assessment lists "clutch player" under strengths. Legal has asked him to provide a source.
- Coworkers describe him as consistent. When pressed, they declined to say at what.
- We considered a promotion to spectator, but he has been doing that job unofficially for quite some time.

**List title:** Areas for improvement
- <b>Attendance:</b> arrives to every round, rarely stays.
- <b>Teamwork:</b> team kill count is {{roast.tk}}. We need to talk.
- <b>Goals:</b> survive long enough to have one.
- <b>Compensation:</b> paid in sighs from the rest of the squad.

## 3. Court Is in Session

**Heading:** The People v. BeastGaming2002

**Paragraphs**
- Exhibit A: a <b>{{roast.kd}} K/D</b>. The defense asked to have it suppressed, mostly out of mercy.
- Exhibit B: <b>{{roast.firstDeaths}} first deaths</b>. The prosecution calls it a pattern. The defense calls no witnesses, because they were all spectating him.
- Exhibit C. {{roast.tkSentence}}
- The jury reviewed the replay and asked whether they could unwatch it. The judge said he'd been wondering the same thing.
- A character witness was called to describe his game sense. The chair remained empty, which both sides accepted as accurate.
- In closing, the defense argued that he means well. The prosecution replied that meaning well has never cleared a room.

**List title:** The charges
- <b>Abandonment:</b> leaving teammates a player short.
- <b>Loitering:</b> {{roast.hours}} hours with no apparent purpose.
- <b>Impersonation:</b> using the word "Gaming" in his name.
- <b>Aggravating factor:</b> saying "my bad" as if there were only one.

## 4. Weather Forecast

**Heading:** Today's Forecast: Heavy Losses

**Paragraphs**
- Expect a <b>{{roast.kd}} K/D</b> front moving through your lobby, with visibility limited to the killcam.
- Accumulated deaths now stand at <b>{{roast.deaths}}</b>. Residents are advised to stop expecting a thaw.
- In scattered <b>1v3 clutches</b>, the record is {{roast.clutchSentence}}
- A high-pressure system is building over voice chat, as teammates try very hard to stay polite.
- Overnight, conditions remain unchanged, with a strong chance of someone saying, "How did you not see him?"
- There is a slight possibility of improvement. Our meteorologists include it purely so they have something nice to say.

**List title:** Safety advisories
- <b>Early warning:</b> first deaths have reached {{roast.firstDeaths}}.
- <b>Friendly fire watch:</b> team kill count is {{roast.tk}}. Take cover from your own side.
- <b>Long range outlook:</b> more of this.
- <b>Morning commute:</b> a short trip from spawn to the nearest ambush.

## 5. Product Recall

**Heading:** Urgent Recall: BeastGaming2002

**Paragraphs**
- A defect has been found in this teammate. Units are shipping with a <b>{{roast.kd}} K/D</b>.
- Testing covered <b>{{roast.hours}} hours</b>. The fault did not resolve with use.
- Affected units may shut down without warning. First death count: <b>{{roast.firstDeaths}}</b>.
- Customers report that the unit makes confident noises just before failing. This is not a warning system. It is the failure.
- A software update was attempted. The unit skipped the instructions and walked straight into the testing equipment.
- The manufacturer would like to apologize to everyone affected, and to the concept of quality control.

**List title:** If you own this teammate
- <b>Stop use immediately.</b> Especially in ranked.
- <b>Keep your distance.</b> Team kill count: {{roast.tk}}.
- <b>No refunds.</b> You queued with him. That's on you.
- <b>Disposal:</b> recycle the headset. Someone else might get use out of it.

## 6. Museum Exhibit

**Heading:** The Museum of Lost Rounds

**Paragraphs**
- Welcome to our centerpiece: <b>{{roast.deaths}} deaths</b>, a lifetime collection assembled one poor decision at a time.
- To your left, <b>{{roast.kills}} kills</b>. Please don't use flash photography. They're rare enough to be fragile.
- The Montagne wing displays rounds: <b>{{roast.montRounds}}</b>, kills: <b>{{roast.montKills}}</b>, deaths: <b>{{roast.montDeaths}}</b>. The shield was real. The protection was conceptual.
- This quiet gallery is devoted to his best calls. We're still waiting for the first piece to arrive.
- Visitors often ask whether the gameplay is a reenactment. No. Nobody could fake this level of commitment.
- Our restoration team tried to recover his dignity from the replay footage. The damage was too extensive.

**List title:** Gift shop favorites
- <b>The "I Had Him" poster.</b> He did not have him.
- <b>Commemorative K/D:</b> {{roast.kd}}, in very small print.
- <b>Audio guide:</b> {{roast.hours}} hours of "where was he?"
- <b>Restricted area:</b> the objective, where he is rarely seen.

## 7. Patch Notes

**Heading:** BeastGaming2002 Patch Notes

**Paragraphs**
- No changes to the K/D this update. It remains <b>{{roast.kd}}</b> and is working as nobody intended.
- After <b>{{roast.hours}} hours</b> of testing, developers still cannot locate the improvement.
- {{roast.tkSentence}}
- Fixed an issue where teammates briefly felt hopeful. The first round should now correct this immediately.
- Updated the callout system: "he's over there" still provides no useful direction.
- Next patch may introduce looking before peeking. This feature is experimental and has met strong resistance.

**List title:** Known issues
- <b>Player may die first.</b> Occurrences: {{roast.firstDeaths}}.
- <b>Montagne shield fails to block reputation damage.</b> Rounds tested: {{roast.montRounds}}.
- <b>Game sense not loading.</b> Reinstalling did not help.
- <b>Compatibility:</b> works with any team willing to suffer.

## 8. Report Card

**Heading:** Report Card: Siege 101

**Paragraphs**
- <b>Math:</b> {{roast.kills}} kills against {{roast.deaths}} deaths. Even the calculator looked disappointed.
- <b>Attendance:</b> {{roast.hours}} hours. Proof that showing up is not the same as learning.
- <b>Final exam, the 1v3:</b> the record is {{roast.clutchSentence}}
- <b>Geography:</b> knows every corner of the map, mainly as places he has been surprised from.
- <b>Communication:</b> delivers detailed reports after the information has expired.
- <b>Extra credit:</b> none awarded. Announcing that you meant to do that does not count as a project.

**List title:** Teacher comments
- <b>Participates briefly.</b> First deaths: {{roast.firstDeaths}}.
- <b>Does not play well with others.</b> Team kill count: {{roast.tk}}.
- <b>Parent conference requested.</b> Bring the killfeed.
- <b>Recommendation:</b> repeat the class, preferably muted.

## 9. Frequently Asked Questions

**Heading:** BeastGaming2002: Your Questions Answered

**Paragraphs**
- <b>Is he really that bad?</b> His K/D is <b>{{roast.kd}}</b>. Next question.
- <b>Maybe he's just new?</b> He has <b>{{roast.hours}} hours</b>. He's about as new as the excuses.
- <b>Can he at least hold a shield?</b> On Montagne, rounds: <b>{{roast.montRounds}}</b>, kills: <b>{{roast.montKills}}</b>, deaths: <b>{{roast.montDeaths}}</b>. He can hold it. Please don't ask follow-ups.
- <b>Does he have a strategy?</b> He has a direction and a feeling. Neither has passed inspection.
- <b>Is he lagging?</b> His excuses arrive instantly, so the connection seems fine.
- <b>Will he improve?</b> We forwarded your question to the future. It asked not to be involved.

**List title:** People also ask
- <b>Where did he go?</b> Spectator cam. First deaths: {{roast.firstDeaths}}.
- <b>Was that a teammate?</b> It was. Team kill count: {{roast.tk}}.
- <b>Should I queue with him?</b> Only if you enjoy a challenge you didn't select.
- <b>Is there a good time to rely on him?</b> We'll update this answer when someone finds one.

## 10. Airline Safety Briefing

**Heading:** Welcome Aboard Flight {{roast.kd}}

**Paragraphs**
- This is your pre-round safety briefing. Your teammate's K/D is <b>{{roast.kd}}</b>, so please locate your nearest exit.
- Our crew has logged <b>{{roast.hours}} hours</b>. Please don't confuse that with knowing how to land.
- In the event of a <b>1v3</b>, do not hold your breath. Historically, the record is {{roast.clutchSentence}}
- Should the plan lose pressure, an excuse will drop from above. He will secure his own first.
- Our flight path takes us directly past common sense. Unfortunately, we will not be stopping.
- We thank you for flying with us. You had other options, and we respect your right to regret this one.

**List title:** Before takeoff
- <b>Secure your own round first.</b> He can't help you with it.
- <b>Expect early turbulence.</b> First deaths: {{roast.firstDeaths}}.
- <b>Remain alert near crew.</b> Team kill count: {{roast.tk}}.
- <b>Emergency lighting:</b> follow the trail of dropped chances to the nearest exit.

## 11. Real Estate Listing

**Heading:** Prime Spot on Your Roster, Rarely Occupied

**Paragraphs**
- Charming teammate slot, vacant for much of the round. First deaths to date: <b>{{roast.firstDeaths}}</b>.
- Comes with a vintage <b>{{roast.kd}} K/D</b>. Needs work. All of it.
- Previous occupant spent <b>{{roast.hours}} hours</b> on renovations. There are no visible results.
- The listing advertises excellent positioning. Our inspector believes this refers to the photographer, not the player.
- Natural light floods every angle he forgot to check. Unfortunately, so do enemies.
- Interested squads can schedule a viewing. Spectator mode offers by far the best tour.

**List title:** Property features
- <b>Open floor plan:</b> mainly him, open on the floor.
- <b>Security system:</b> one Montagne shield, rounds used {{roast.montRounds}}, results disputed.
- <b>Neighbors:</b> nervous. Team kill count: {{roast.tk}}.
- <b>Disclosure:</b> the foundation consists mostly of excuses.

## 12. Sports Broadcast

**Heading:** Live From the Bottom of the Scoreboard

**Paragraphs**
- What a career we're looking at: <b>{{roast.kills}} kills</b>, <b>{{roast.deaths}} deaths</b>, and no sign of a comeback special.
- This season, wins: <b>{{roast.seasonWins}}</b>, losses: <b>{{roast.seasonLosses}}</b>. Analysts agree that he was present for them.
- Down to a <b>1v3</b>, and the crowd leans in. Folks, the record is {{roast.clutchSentence}}
- His positioning leaves the commentators speechless. Eventually, one asks whether the controller is facing the right way.
- We go to the replay for a closer look. Somehow, slowing it down gives him no extra time to react.
- The post-match panel searched for a highlight and ended up showing a teammate's. It was the responsible choice.

**List title:** Keys to the game
- <b>Stay alive past the intro.</b> First death count: {{roast.firstDeaths}}.
- <b>Check the jersey color.</b> Team kill count: {{roast.tk}}.
- <b>Find the enemy.</b> Preferably before they find him.
- <b>Halftime adjustment:</b> try looking where the opponents are.

## 13. Corporate Earnings Call

**Heading:** BeastGaming Holdings: Investor Update

**Paragraphs**
- Our flagship metric, K/D, came in at <b>{{roast.kd}}</b>. We remain committed to not discussing it.
- Total liabilities: <b>{{roast.deaths}} deaths</b>. Total assets: <b>{{roast.kills}} kills</b>. The auditors have left the building.
- We've invested <b>{{roast.hours}} hours</b>. Return on investment is still awaiting its first appearance.
- Management attributes recent challenges to market conditions. The market is five people, and one of them keeps peeking without a plan.
- Our innovation department developed a new excuse. Unfortunately, early testing shows it performs like the old ones.
- Analysts asked for a path to profitability. We showed them the minimap, and they said we seemed lost.

**List title:** Shareholder concerns
- <b>Early exits:</b> {{roast.firstDeaths}} first deaths.
- <b>Internal losses:</b> team kill count {{roast.tk}}.
- <b>Guidance:</b> sell. Sell the headset too.
- <b>Risk disclosure:</b> past performance may be painfully indicative of future results.

## 14. Montagne Appreciation Day

**Heading:** In Honor of One Very Tired Shield

**Paragraphs**
- Montagne brings a giant extendable shield. BeastGaming2002 brings the part where it somehow isn't enough.
- Shield service record: rounds <b>{{roast.montRounds}}</b>, kills <b>{{roast.montKills}}</b>, deaths <b>{{roast.montDeaths}}</b>. It deserves a medal and a transfer.
- And outside the shield, a <b>{{roast.kd}} K/D</b>. So no, taking it away won't fix anything.
- The shield asked for hazard pay. Management reviewed the footage and approved counseling instead.
- Even the best barrier cannot stop a player from creating a brand-new problem behind it.
- Today we thank the shield for its service. It has absorbed bullets, blame and a deeply upsetting amount of confidence.

**List title:** The shield's grievances
- <b>"I can only cover one side."</b> He keeps finding the other ones.
- <b>"I extend."</b> His round doesn't.
- <b>"I've had {{roast.hours}} hours of this account."</b> Not all spent with me, thankfully.
- <b>"I am not a personality."</b> Standing behind me doesn't automatically make you useful.

## 15. The Goyo Files

**Heading:** Case File: What Happened to Goyo?

**Paragraphs**
- The evidence: a <b>{{roast.goyoKd}} K/D</b>, built from <b>{{roast.goyoKills}} {{roast.goyoKillsPlural}}</b> and <b>{{roast.goyoDeaths}} deaths</b>.
- Investigators first suspected a bad day. Then they looked at the overall <b>{{roast.kd}} K/D</b> and ruled it a lifestyle.
- Goyo's shields are built to start fires. The only thing getting burned here is the pick.
- Witnesses say Goyo was selected with confidence. Detectives consider that the most suspicious part.
- A reconstruction of the plan produced one diagram: an arrow pointing toward trouble, followed by silence.
- The case remains open because investigators cannot determine whether this was gameplay or a cry for help.

**List title:** Detective's notes
- <b>Motive:</b> unclear.
- <b>Weapon:</b> present, apparently decorative.
- <b>Suspect:</b> seen early in the round, then horizontally. First deaths: {{roast.firstDeaths}}.
- <b>Forensic finding:</b> no fingerprints on the objective.

## 16. Speedrun World

**Heading:** Any% Return to Spectator

**Paragraphs**
- BeastGaming2002 isn't dying early. He's running a category. First deaths: <b>{{roast.firstDeaths}}</b>.
- He has practiced for <b>{{roast.hours}} hours</b>, and the route to the death screen is extremely well rehearsed.
- Career death count: <b>{{roast.deaths}}</b>. That's what dedication to the craft looks like.
- The community studies his route frame by frame, mainly to learn which decisions to remove.
- Commentators praise the efficiency. One careless peek can skip preparation, execution and all that tedious winning.
- He says the next run will be cleaner. Spectators fear that means he'll reach the death screen with fewer detours.

**List title:** Advanced strats
- <b>Skip the intel.</b> Information only slows you down.
- <b>Peek the same angle twice.</b> The second time is for consistency.
- <b>Skip the 1v3 victory screen.</b> He's very good at never triggering it.
- <b>Required technique:</b> enter danger before checking whether it's occupied.

## 17. Tech Support

**Heading:** Support Ticket: Teammate Not Responding

**Paragraphs**
- Issue reported: output stuck at <b>{{roast.kd}} K/D</b>.
- User says he has tried turning it off and on again for <b>{{roast.hours}} hours</b>. The problem keeps turning back on.
- {{roast.tkSentence}}
- We asked him to describe the steps before the error. He started with "I pushed," and the technician understood immediately.
- Support recommends clearing his confidence cache. It appears to contain information from a much better player.
- The issue has been escalated to a specialist, who watched the replay and asked to return to ordinary hardware.

**List title:** Troubleshooting
- <b>Is he plugged in?</b> Yes. Sadly, that's not it.
- <b>Does he disconnect early?</b> No, just dies. First deaths: {{roast.firstDeaths}}.
- <b>Ticket status:</b> closed as "cannot be fixed."
- <b>Diagnostic result:</b> the loose connection is between decision and consequence.

## 18. Infomercial

**Heading:** Tired of Winning Rounds Easily?

**Paragraphs**
- Introducing BeastGaming2002, the teammate that adds difficulty to any lobby, with a <b>{{roast.kd}} K/D</b>.
- But wait, there's less! First deaths: <b>{{roast.firstDeaths}}</b>. Enjoy playing short-handed from the comfort of your own squad.
- Act now and receive a clutch package where the record is {{roast.clutchSentence}}
- Do your friends enjoy communication that arrives just too late to help? Have we got a package for them!
- Watch as he transforms a manageable round into a group activity in damage control.
- Satisfied customers could not be reached for comment. We searched everywhere, including places that don't exist.

**List title:** Order today and get
- <b>Surprise friendly fire.</b> Team kill count: {{roast.tk}}.
- <b>A shield demonstration.</b> Montagne rounds: {{roast.montRounds}}.
- <b>No money-back guarantee.</b> Or any other kind.
- <b>Bonus accessory:</b> a fresh excuse with no assembly required.

## 19. Insurance Claim

**Heading:** Claim Denied: Foreseeable Damage

**Paragraphs**
- You filed a claim for one lost ranked match. Our records show your teammate has a <b>{{roast.kd}} K/D</b>.
- With <b>{{roast.deaths}} deaths</b> on file, we can't call this an accident.
- {{season.name}} losses currently stand at <b>{{roast.seasonLosses}}</b>. Your policy doesn't cover things you could see coming.
- The adjuster reviewed your statement that "he said he had it." Our policy classifies that phrase as a warning.
- Photographs from the scene show an exposed player, several bad options and no sign that any good one was considered.
- You may appeal this decision. Please include evidence that trusting him was something other than a lifestyle choice.

**List title:** Policy exclusions
- <b>Early elimination.</b> First deaths: {{roast.firstDeaths}}.
- <b>Damage from your own team.</b> Team kill count: {{roast.tk}}.
- <b>Relying on him in a 1v3.</b> Considered reckless.
- <b>Premium increase:</b> applies every time you say "one more match."

## 20. Awards Night

**Heading:** The Lifetime Underachievement Awards

**Paragraphs**
- Tonight we honor <b>{{roast.hours}} hours</b> of work with absolutely nothing to prove for it.
- Best Supporting Corpse goes to BeastGaming2002. First deaths: <b>{{roast.firstDeaths}}</b>. No acceptance speech, he's already gone.
- Best Visual Effects: a <b>{{roast.kd}} K/D</b> that people assume has been edited.
- Best Original Screenplay goes to the explanation after the round. Remarkably, none of it resembles what happened.
- For Best Sound Design: the confident "watch this," followed immediately by an uncomfortable silence.
- The committee considered a clutch tribute reel, but even the editor could not make an empty folder feel inspirational.

**List title:** Other nominations
- <b>Best Villain:</b> him, to his own team. Team kill count: {{roast.tk}}.
- <b>Best Prop:</b> the Montagne shield.
- <b>Best Comeback:</b> category canceled due to lack of confidence.
- <b>Red carpet moment:</b> walking into the open as though someone asked for photos.

## 21. Assembly Instructions

**Heading:** How to Build a Losing Round

**Paragraphs**
- Begin with one player carrying a <b>{{roast.kd}} K/D</b>. No tools or talent required.
- Season to taste with the {{season.name}} record: wins <b>{{roast.seasonWins}}</b>, losses <b>{{roast.seasonLosses}}</b>.
- Let sit for <b>{{roast.hours}} hours</b>. It will not improve, but it will be very established.
- Add one confident plan. Do not inspect it for strength, since it will collapse during installation.
- Attach the callout after the situation has changed. Tighten until nobody knows where anyone is.
- Your finished round may look nothing like the picture. That is because the picture shows people succeeding.

**List title:** Assembly steps
- <b>Step 1:</b> remove one player early. First deaths: {{roast.firstDeaths}}.
- <b>Step 2:</b> loosen a teammate. Team kill count: {{roast.tk}}.
- <b>Step 3:</b> look for leftover game sense. There was none in the box.
- <b>Step 4:</b> insert "my bad" until the excuse compartment is full.

## 22. Charity Telethon

**Heading:** Save the Rounds

**Paragraphs**
- Every day, innocent ranked rounds are placed in the care of a <b>{{roast.kd}} K/D</b>.
- The enemy team has already received generous support. Lifetime deaths donated: <b>{{roast.deaths}}</b>.
- For just one competent teammate, you could change a round forever. We have been unable to find a volunteer.
- With your support, a teammate can learn that sprinting toward gunfire is not the same as providing assistance.
- Here we see a squad rebuilding after another surprise decision. They remain brave, but their patience needs funding.
- Please give generously: a callout, a little cover, or the strength to leave the lobby before the next queue.

**List title:** Who needs your help
- <b>The abandoned four.</b> First deaths: {{roast.firstDeaths}}.
- <b>Friendly fire survivors,</b> and those who weren't. Team kill count: {{roast.tk}}.
- <b>One exhausted shield.</b> Montagne rounds: {{roast.montRounds}}.
- <b>Emergency relief:</b> headsets that block only the phrase "I got this."

## 23. Black Box Recording

**Heading:** Crash Investigation: What Went Wrong

**Paragraphs**
- Investigators recovered the data. K/D at time of incident: <b>{{roast.kd}}</b>. Also at most other times.
- Pilot experience was <b>{{roast.hours}} hours</b>, which eliminates the theory that this was his first time.
- The final approach was a <b>1v3</b>. For context, the record is {{roast.clutchSentence}}
- The final transmission was "trust me." Investigators have listed those words as the beginning of the emergency.
- Multiple warning signs were present, including common sense, which was repeatedly dismissed as background noise.
- The safety board recommends checking the angle, communicating clearly and replacing at least one of our assumptions about his ability.

**List title:** Contributing factors
- <b>Early system failure:</b> {{roast.firstDeaths}} first deaths.
- <b>Internal damage:</b> team kill count {{roast.tk}}.
- <b>Root cause:</b> the person holding the controls.
- <b>Preventable action:</b> moving forward because nothing bad had happened in the last second.

## 24. Delivery Tracking

**Heading:** Your Kill Is Delayed

**Paragraphs**
- Tracking update: <b>{{roast.kills}} kills</b> delivered over a career. <b>{{roast.deaths}} deaths</b> returned to sender.
- Your order has spent <b>{{roast.hours}} hours</b> in transit and still can't find the right address.
- Goyo shipment: <b>{{roast.goyoKills}} {{roast.goyoKillsPlural}}</b>, against <b>{{roast.goyoDeaths}} deaths</b>. Please inspect the package for effort.
- The courier reports that the destination was clearly marked. Beast took a scenic route through every available sightline.
- Customer service offered an estimated arrival for useful gameplay. The date field simply displayed "good luck."
- A replacement plan has been dispatched. Please do not let the original recipient open it.

**List title:** Tracking history
- <b>Left spawn.</b>
- <b>Delivery failed.</b> First deaths: {{roast.firstDeaths}}.
- <b>Delivered to wrong team.</b> Team kill count: {{roast.tk}}.
- <b>Package condition:</b> confidence intact, execution crushed.

## 25. Tour Guide

**Heading:** A Guided Tour of the Killfeed

**Paragraphs**
- On your right is BeastGaming2002's name. No, the other side of the kill icon. It usually is.
- This historic site holds <b>{{roast.deaths}} deaths</b>. Please keep your voices down out of respect for the K/D, which is <b>{{roast.kd}}</b>.
- We now visit the <b>1v3</b> ruins, where the record is {{roast.clutchSentence}}
- Notice the architecture of this decision. No cover supports it, yet somehow he expects it to stand.
- Photography is encouraged, though our guide recommends moving quickly if you hope to capture him alive.
- At the end of our tour, please exit through the post-match menu. Refunds for your time are not available.

**List title:** Tour highlights
- <b>Early landmarks:</b> first deaths, {{roast.firstDeaths}}.
- <b>The shield district:</b> Montagne rounds, {{roast.montRounds}}.
- <b>Danger zone:</b> anywhere teammates are. Team kill count: {{roast.tk}}.
- <b>Cultural experience:</b> hearing the traditional phrase, "Where was he?"

## 26. Terms of Service

**Heading:** Terms and Conditions of Queuing With Beast

**Paragraphs**
- By clicking Ready, you acknowledge a teammate with a <b>{{roast.kd}} K/D</b>.
- The provider makes no promise that <b>{{roast.hours}} hours</b> of experience will be applied to your match.
- {{roast.tkSentence}}
- Any claim that the player "has your back" is promotional language and may not describe the actual location of your back.
- In case of disagreement, the killfeed will serve as arbitrator. Historically, it has been unsympathetic.
- Cancellation requires leaving the squad before another ready check. Verbal protests while accepting the invite are invalid.

**List title:** You agree that
- <b>He may leave your round early.</b> First deaths: {{roast.firstDeaths}}.
- <b>A 1v3 is not a rescue plan.</b> Don't build your hopes on it.
- <b>All complaints are valid</b> and will change nothing.
- <b>Service limitations:</b> common sense may be unavailable in your region.

## 27. Science Fair

**Heading:** Does Practice Make Perfect? A Study

**Paragraphs**
- <b>Hypothesis:</b> with enough play, a person will improve.
- <b>Experiment:</b> <b>{{roast.hours}} hours</b>. <b>Result:</b> a <b>{{roast.kd}} K/D</b>. We'd like to withdraw the hypothesis.
- <b>Shield trial:</b> Montagne rounds <b>{{roast.montRounds}}</b>, kills <b>{{roast.montKills}}</b>, deaths <b>{{roast.montDeaths}}</b>. Adding equipment did not rescue the experiment.
- Our control group watched where it was going. Researchers noticed several immediate benefits.
- A second experiment tested advice from teammates. The subject acknowledged every word before doing something else.
- The conclusion is that experience only helps when it changes behavior. This discovery was apparently not shared with the subject.

**List title:** Observations
- <b>Subject expires early.</b> First deaths: {{roast.firstDeaths}}.
- <b>Subject affects nearby samples.</b> Team kill count: {{roast.tk}}.
- <b>Further research:</b> nobody will fund it.
- <b>Lab safety:</b> do not expose fragile hope to the live demonstration.

## 28. Film Noir

**Heading:** The Long Walk to Spectator

**Paragraphs**
- It was a ranked night. A <b>{{roast.kd}} K/D</b> walked into my lobby, and I knew it was trouble.
- He said he'd been around. <b>{{roast.hours}} hours</b>. The kind of hours that don't teach a man anything.
- Then came the <b>1v3</b>. I checked his file: the record is {{roast.clutchSentence}}
- He spoke in calm, certain sentences. That should've tipped me off, because the facts were screaming.
- I followed his trail past an unchecked doorway. By the time I understood the plan, it had stopped moving.
- The city has seen plenty of mysteries. None harder than why we keep taking his word for it.

**List title:** Clues I missed
- <b>He always left early.</b> First deaths: {{roast.firstDeaths}}.
- <b>His friends looked nervous.</b> Team kill count: {{roast.tk}}.
- <b>The name said Beast.</b> The evidence said bait.
- <b>Final warning:</b> "Relax," said right before there was something to worry about.

## 29. Fantasy Quest

**Heading:** The Legend of the Fallen Teammate

**Paragraphs**
- Legend speaks of a warrior who fell <b>{{roast.deaths}} times</b> and learned from remarkably few of them.
- He carried the mighty Shield of Montagne. Quests: <b>{{roast.montRounds}}</b>. Foes felled: <b>{{roast.montKills}}</b>. Times fallen: <b>{{roast.montDeaths}}</b>. The bards asked for different material.
- When three enemies stood before him alone, the ancient record is {{roast.clutchSentence}}
- The village elder offered a prophecy: "Check your corners." Our hero treated it as optional side content.
- His companions prepared a careful strategy. He answered the call of adventure by wandering somewhere else entirely.
- The tale ends with a request for another champion. The kingdom has learned to ask for references.

**List title:** Character sheet
- <b>Experience:</b> {{roast.hours}} hours. Level-ups still pending.
- <b>Initiative:</b> first to fall, count {{roast.firstDeaths}}.
- <b>Alignment:</b> unclear to allies. Team kill count: {{roast.tk}}.
- <b>Cursed item:</b> a confidence amulet with no supporting stats.

## 30. Time Capsule

**Heading:** A Message to Future Gamers

**Paragraphs**
- To whoever finds this: we had a player with a <b>{{roast.kd}} K/D</b>. We hope your civilization has made progress.
- We gave him <b>{{roast.hours}} hours</b>. If he's improved by the time you open this, check that it's the same guy.
- We've enclosed <b>{{roast.deaths}} deaths</b>. The kills took up much less room: <b>{{roast.kills}}</b>.
- We have included advice about looking before entering a room. Please verify whether future humans still find this complicated.
- If your society has solved teamwork, send help back to this moment. A competent person would also be accepted.
- Open this again in a century. Even then, please don't ask for more patience. We had to leave some for ourselves.

**List title:** Also in the capsule
- <b>A record of early exits:</b> {{roast.firstDeaths}} first deaths.
- <b>A Goyo file:</b> {{roast.goyoKd}} K/D. Handle gently.
- <b>An apology</b> from nobody, because he queued again.
- <b>Preservation note:</b> seal his confidence separately; it expands without cause.

## 31. Month-End Closing

**Heading:** The Books Are Closed. The Damage Isn't.

**Paragraphs**
- Final audit: <b>{{roast.kills}} kills</b>, <b>{{roast.deaths}} deaths</b>, <b>{{roast.kd}} K/D</b>. Every number has been checked for signs of life.
- {{season.name}} balance: wins <b>{{roast.seasonWins}}</b>, losses <b>{{roast.seasonLosses}}</b>.
- Tomorrow is another day, which is less of a promise than a threat.
- We tried to move his mistakes into last month's records, but they have scheduled a return engagement.
- The closing checklist includes improving awareness, communication and survival. That is currently a very ambitious list.
- Our new forecast assumes tomorrow will bring fresh opportunities. It makes no claim that he will notice them.

**List title:** Carried forward
- <b>First deaths:</b> {{roast.firstDeaths}}.
- <b>Team kills:</b> {{roast.tk}}.
- <b>Lessons learned:</b> none on the books.
- <b>Audit note:</b> "almost had it" cannot be recorded as a result.

---

## 32. Cooking Show

**Heading:** Tonight's Special: Well-Done Teammate

**Paragraphs**
- Today we start with one <b>{{roast.kd}} K/D</b>. It smells off, but that's how it came.
- Let it marinate for <b>{{roast.hours}} hours</b>. You'll notice no change in flavor or ability.
- Fold in <b>{{roast.deaths}} deaths</b>. You'll need a much bigger bowl.
- Add a splash of overconfidence until it completely overpowers the strategy. No measuring is required.
- Check the plan for doneness. If it falls apart immediately, congratulations, you've followed his recipe.
- Our judges tasted improvement but later confirmed it came from a different contestant's plate.

**List title:** Recipe notes
- <b>Prep time:</b> first deaths so far, {{roast.firstDeaths}}.
- <b>Allergens:</b> friendly fire. Team kill count: {{roast.tk}}.
- <b>Serving suggestion:</b> serve to the other team.
- <b>Chef's secret:</b> keep common sense far away from the mixing bowl.

## 33. Obituary

**Heading:** In Loving Memory of This Round

**Paragraphs**
- The round passed away unexpectedly, though not to anyone who saw the <b>{{roast.kd}} K/D</b>.
- It is survived by teammates who are now playing a man down.
- He leaves behind a legacy of <b>{{roast.deaths}} deaths</b>, all of them in-game and few of them necessary.
- Friends remember how he'd say, "I know where he is." Sadly, knowledge and accuracy never met.
- The service included a moment of silence, although several teammates felt his callouts had already provided enough dead air.
- A memorial plan will be established. Nobody has agreed to follow it, which feels like the proper tribute.

**List title:** In lieu of flowers
- <b>Send help:</b> first deaths, {{roast.firstDeaths}}.
- <b>Send armor:</b> team kill count, {{roast.tk}}.
- <b>Do not send:</b> another ranked invite.
- <b>Final request:</b> stop calling that approach "tactical."

## 34. Dating Profile

**Heading:** Swipe Left on This Squad Invite

**Paragraphs**
- Hi, I'm Beast. My hobbies include a <b>{{roast.kd}} K/D</b> and leaving rounds early.
- I've spent <b>{{roast.hours}} hours</b> working on myself. We don't need to discuss the results.
- My longest relationship is with the spectator camera. It's seen me at my worst, which is also my usual.
- I describe myself as supportive. Please don't ask my references what I've been supporting.
- My ideal date starts with trust and ends when you see the replay. We can split the emotional damage.
- I'm looking for someone who accepts me as I am. The ranked ladder has declined to make that commitment.

**List title:** Red flags
- <b>Leaves first:</b> count, {{roast.firstDeaths}}.
- <b>Hurts the people closest:</b> team kill count, {{roast.tk}}.
- <b>Hides behind things:</b> Montagne rounds, {{roast.montRounds}}.
- <b>Relationship goal:</b> find someone who thinks "I got this" is enough evidence.

## 35. Job Interview

**Heading:** So, Why Should We Queue With You?

**Paragraphs**
- "What's your greatest strength?" He points to <b>{{roast.hours}} hours</b>. We asked for a strength.
- "And your weakness?" He slides over a <b>{{roast.kd}} K/D</b> and asks how much time we have.
- "How do you perform under pressure in a <b>1v3</b>?" His file says the record is {{roast.clutchSentence}}
- He says he works well independently. Reviewers think this explains why nobody can find him when the team needs help.
- When asked where he sees himself in five years, he said "carrying." The interviewer coughed for a very long time.
- We offered a practical exercise: communicate one useful thing. He asked whether enthusiasm could be submitted instead.

**List title:** Reference check
- <b>Punctuality:</b> early to his own elimination, first deaths {{roast.firstDeaths}}.
- <b>Coworker safety:</b> team kill count {{roast.tk}}.
- <b>Decision:</b> we'll keep looking.
- <b>Salary expectation:</b> full credit for a teammate's heavy lifting.

## 36. GPS Navigation

**Heading:** Recalculating Your Match

**Paragraphs**
- In a few steps, you will arrive at the spectator screen.
- This route has been traveled before: <b>{{roast.deaths}} deaths</b>. There are no new shortcuts.
- Current navigation accuracy is a <b>{{roast.kd}} K/D</b>. Please consider asking literally anyone for directions.
- Continue past cover, ignore the warning and take the next available mistake. Your destination is much closer now.
- Satellite imagery found a safer route. Unfortunately, it required patience and has been removed from his preferences.
- The voice assistant tried to say "make a U-turn." After watching him move, it said, "Honestly, just stop."

**List title:** Traffic alerts
- <b>Hazard ahead:</b> your own teammate. Team kill count: {{roast.tk}}.
- <b>Early exit:</b> first deaths, {{roast.firstDeaths}}.
- <b>Rerouting:</b> around him wherever possible.
- <b>Parking:</b> available behind a teammate who knows what they're doing.

## 37. Space Mission

**Heading:** Mission Control, We Have a Teammate

**Paragraphs**
- Launch status: <b>{{roast.hours}} hours</b> of preparation, followed by immediate loss of signal.
- Telemetry reports a <b>{{roast.kd}} K/D</b>. Engineers asked if the sensor was upside down.
- {{roast.tkSentence}}
- The crew carefully reviewed the objective. Our navigator later admitted Beast had been reading the snack menu.
- We lost visual contact during a routine operation, if walking into unexamined danger counts as routine.
- Command considered sending a rescue team but chose not to expose additional personnel to the same decision-making process.

**List title:** Mission log
- <b>Early signal loss:</b> first deaths, {{roast.firstDeaths}}.
- <b>Heat shield:</b> Montagne rounds, {{roast.montRounds}}.
- <b>Intelligent life:</b> search continuing.
- <b>Black hole:</b> every useful callout disappears into his headset.

## 38. Library Catalog

**Heading:** Filed Under: Tragedy

**Paragraphs**
- This volume contains <b>{{roast.deaths}} deaths</b>. The chapter on kills, all <b>{{roast.kills}}</b> of them, is a much lighter read.
- The author researched for <b>{{roast.hours}} hours</b> and still missed the main point.
- Readers hoping for a heroic <b>1v3</b> should know that the record is {{roast.clutchSentence}}
- The introduction promises a hero. By the next page, readers are searching the cover for the word "satire."
- Notes in the margin say "check that angle." Somehow, the author crossed them out and wrote "nah."
- Please return this story on time. We need the shelf space for something with a believable path to victory.

**List title:** Related titles
- <b>Gone Before Chapter One:</b> first deaths, {{roast.firstDeaths}}.
- <b>With Friends Like These:</b> team kill count, {{roast.tk}}.
- <b>Winning for Beginners:</b> never checked out.
- <b>Reference section:</b> the chapter on awareness has never been opened.

## 39. Fitness Coach

**Heading:** No Pain, No Gain, No Gain

**Paragraphs**
- We've put in <b>{{roast.hours}} hours</b> of training. The only thing getting stronger is the case against practice.
- Your K/D today is <b>{{roast.kd}}</b>. Let's work on lifting that. Spot him, somebody.
- Next set: staying alive. Just one rep. We believe in lowering the goal.
- Maintain your form: raise confidence, lower awareness and jog directly into the problem.
- We offered resistance training. He interpreted this as ignoring every piece of advice with maximum effort.
- You don't need to be perfect today. Just make one decision that doesn't require your teammates to recover.

**List title:** Workout plan
- <b>Warm-up:</b> try not to add to first deaths, currently {{roast.firstDeaths}}.
- <b>Core strength:</b> Montagne rounds, {{roast.montRounds}}.
- <b>Cool-down:</b> keep the team kill count at {{roast.tk}}. Please.
- <b>Personal record:</b> longest explanation for the shortest attempted play.

## 40. Wine Tasting

**Heading:** A Bold Vintage of Disappointment

**Paragraphs**
- On the nose, we're getting a <b>{{roast.kd}} K/D</b>, with strong notes of "where did he go?"
- Aged for <b>{{roast.hours}} hours</b>. Proof that age doesn't improve everything.
- The finish is extremely short, much like his average appearance in a story about winning.
- There's an earthy quality to this decision, probably because it ends very close to the floor.
- We also detect a light, delicate game plan. It evaporates the moment it meets an actual opponent.
- Experts recommend letting this player breathe. The team should use that time to prepare something that might work.

**List title:** Tasting notes
- <b>Opens early:</b> first deaths, {{roast.firstDeaths}}.
- <b>Bitter aftertaste:</b> team kill count, {{roast.tk}}.
- <b>Pairs well with:</b> an apology.
- <b>Storage:</b> keep corked until someone can explain the last push.

## 41. Archaeological Dig

**Heading:** Unearthing the Lost Aim

**Paragraphs**
- Our team has excavated <b>{{roast.deaths}} deaths</b> and is still searching for a turning point.
- Carbon dating confirms <b>{{roast.hours}} hours</b> of activity. Evidence of learning remains disputed.
- We found an ancient shield: Montagne rounds <b>{{roast.montRounds}}</b>, deaths <b>{{roast.montDeaths}}</b>. Even archaeology can't explain what it went through.
- Layer one reveals an elaborate excuse. Beneath it, we find the remains of an older, nearly identical excuse.
- Historians believe these ancient movements formed a ritual. Nobody has found a practical explanation for them.
- The site will now be covered again, partly to preserve it and partly so future players don't pick up ideas.

**List title:** Artifacts recovered
- <b>A fragment of a K/D:</b> {{roast.kd}}.
- <b>Signs of early collapse:</b> first deaths, {{roast.firstDeaths}}.
- <b>Game sense:</b> presumed mythical.
- <b>Translation:</b> "trust me" appears beside a diagram of everything going wrong.

## 42. Emergency Drill

**Heading:** This Is Not a Drill. It's Your Teammate.

**Paragraphs**
- Please remain calm. A <b>{{roast.kd}} K/D</b> has been detected in the building.
- Proceed to the nearest competent player. If none are available, you have joined the usual emergency.
- {{roast.tkSentence}}
- If you hear "I've got an idea," move calmly toward cover and await a second opinion.
- Do not attempt to rescue the strategy. It was beyond saving before the demonstration began.
- Once safe, take a headcount and check morale. One of those numbers may be considerably easier to find.

**List title:** Evacuation procedure
- <b>Account for everyone:</b> he may already be out. First deaths: {{roast.firstDeaths}}.
- <b>Do not rely on rescue:</b> especially in a 1v3.
- <b>Meeting point:</b> the post-match apology.
- <b>Fire safety:</b> the phrase "watch this" is not an extinguisher.

## 43. Auction House

**Heading:** Going Once, Going Twice, Gone Early

**Paragraphs**
- Our first lot is a used teammate with <b>{{roast.hours}} hours</b> on him. Condition: much worse than the listing suggests.
- He comes with a certificate for a <b>{{roast.kd}} K/D</b>. Sadly, it's authentic.
- Do we hear one bid? A half bid? Someone offering to take him off the roster?
- This item has excellent sentimental value, mainly because buyers feel sentimental about the time before they queued with it.
- Our appraiser praised the original confidence. Unfortunately, none of the matching skill survived.
- We'll also accept an exchange, ideally for a teammate whose movement doesn't look like an escaped office chair.

**List title:** Lot details
- <b>Quick to leave:</b> first deaths, {{roast.firstDeaths}}.
- <b>Includes damage:</b> team kill count, {{roast.tk}}.
- <b>Reserve price:</b> embarrassingly unmet.
- <b>Authentication:</b> every bad decision appears to be handmade.

## 44. Game Show

**Heading:** Who Wants to Survive the Round?

**Paragraphs**
- For your first question: what has <b>{{roast.hours}} hours</b> and still looks lost? No need to use a lifeline.
- Contestant statistics: <b>{{roast.kills}} kills</b>, <b>{{roast.deaths}} deaths</b>. The audience would like to phone a different friend.
- Final question: win the <b>1v3</b>? Before answering, remember that the record is {{roast.clutchSentence}}
- Audience, which action helps most: A, communicate; B, check; C, wait; or D, absolutely none of the above because Beast has a feeling?
- He asks to consult his instincts. Production reminds him that guessing with confidence doesn't count as a separate lifeline.
- Tonight's grand prize is one successful plan. The host assures our accountants that the money is probably safe.

**List title:** Lifelines
- <b>50/50:</b> still too generous.
- <b>Ask a teammate:</b> check they're all right. Team kill count: {{roast.tk}}.
- <b>Phone a friend:</b> he'll have time after another first death. Count: {{roast.firstDeaths}}.
- <b>Consolation prize:</b> a framed copy of the question he should've asked.

## 45. Driver's Test

**Heading:** Instant Fail

**Paragraphs**
- The applicant entered the test with a <b>{{roast.kd}} K/D</b> and failed before checking the mirrors.
- He claims <b>{{roast.hours}} hours</b> of practice. The cones remain deeply concerned.
- Asked to avoid obstacles, he found every bullet in the neighborhood.
- During parallel parking, he parked every responsibility beside someone else and walked away.
- The instructor said "look both ways." Beast looked once, forgot why and continued with remarkable confidence.
- He asked whether he could retake the test. The department asked for time to reinforce the building first.

**List title:** Examiner notes
- <b>Stalls early:</b> first deaths, {{roast.firstDeaths}}.
- <b>Hits people on his own side:</b> team kill count, {{roast.tk}}.
- <b>License:</b> denied. Controller privileges under review.
- <b>Vehicle inspection:</b> brakes missing from every questionable decision.

## 46. Zoo Announcement

**Heading:** Please Do Not Feed the K/D

**Paragraphs**
- Visitors can now observe a rare <b>{{roast.kd}} K/D</b>. It's much smaller in person.
- Our resident has accumulated <b>{{roast.deaths}} deaths</b>. Keepers have tried teaching him cover.
- His enclosure comes with a shield. Montagne rounds: <b>{{roast.montRounds}}</b>. He keeps treating protection like a puzzle toy.
- This creature communicates through a series of loud excuses. Our researchers have identified "no way" and "he wasn't there."
- Staff built an obstacle course to improve awareness. He became confused at the sign that said "look."
- Remember, every animal learns differently. We're just waiting for evidence that this one is participating.

**List title:** Keeper warnings
- <b>May vanish early:</b> first deaths, {{roast.firstDeaths}}.
- <b>Do not approach as a teammate:</b> team kill count, {{roast.tk}}.
- <b>Please don't tap the glass:</b> it might be his only successful hit today.
- <b>Enrichment activity:</b> identifying which direction danger came from.

## 47. IKEA Style Troubleshooting

**Heading:** FLÖP: Some Competence Not Included

**Paragraphs**
- Your teammate arrived with <b>{{roast.hours}} hours</b> preinstalled. The instructions for using them are missing.
- If your unit displays <b>{{roast.kd}} K/D</b>, it has been assembled exactly as supplied.
- {{roast.tkSentence}}
- Check that the player is facing the correct direction. If not, rotate until at least one opponent is no longer a surprise.
- Do not force awareness into the decision slot. It appears this model was manufactured with an incompatible opening.
- For additional help, call customer support and describe your frustration using only the little confused-person diagram.

**List title:** Parts inventory
- <b>One shield:</b> Montagne rounds, {{roast.montRounds}}.
- <b>Several early exits:</b> first deaths, {{roast.firstDeaths}}.
- <b>Aim bracket:</b> not found in packaging.
- <b>Leftover screws:</b> none. The loose one is already operating the controller.

## 48. Paranormal Investigation

**Heading:** The Case of the Vanishing Teammate

**Paragraphs**
- Witnesses saw him at the start of the round. Then he vanished. First death count: <b>{{roast.firstDeaths}}</b>.
- After <b>{{roast.hours}} hours</b>, investigators can confirm that this haunting is recurring.
- We detected a faint sound near the objective. It was the team asking why they queued with him.
- We left a recorder running to capture the spirit. It picked up "he's right there," spoken from the wrong side of the room.
- The activity increases around reckless choices. Experts cannot determine whether they're summoning trouble or merely volunteering.
- We asked the mystery presence for a useful sign. It showed us a door closing on another perfectly good opportunity.

**List title:** Evidence of the supernatural
- <b>A shrinking K/D:</b> {{roast.kd}}.
- <b>Unexplained damage:</b> team kill count, {{roast.tk}}.
- <b>A successful 1v3:</b> please bring your own evidence.
- <b>Protective measure:</b> burn the script that begins with "I'll just peek."

## 49. Courier Pigeon

**Heading:** An Urgent Message From the Front

**Paragraphs**
- Dear allies, we regret to report that BeastGaming2002 is our backup. Prepare accordingly.
- His records show <b>{{roast.kills}} kills</b> and <b>{{roast.deaths}} deaths</b>. We checked whether the columns had been switched.
- Should we require him in a <b>1v3</b>, know that the record is {{roast.clutchSentence}}
- The morale report is complicated. We have plenty of confidence, mostly concentrated in the one person with the least justification.
- Enclosed is a sketch of the intended strategy. We apologize for the many arrows pointing in unrelated directions.
- Please reply with a proven teammate, a coherent plan or at least a larger envelope for our complaints.

**List title:** Further dispatches
- <b>Early casualties:</b> first deaths, {{roast.firstDeaths}}.
- <b>Our own lines are unsafe:</b> team kill count, {{roast.tk}}.
- <b>Reinforcements:</b> requested, preferably different ones.
- <b>Delivery priority:</b> urgent, before he decides to improvise again.

## 50. Smart Assistant

**Heading:** Sorry, I Can't Find His Impact

**Paragraphs**
- You asked for his K/D. I found <b>{{roast.kd}}</b>. Would you like me to stop searching?
- Playing time: <b>{{roast.hours}} hours</b>. Suggested reminder: use some of them.
- I couldn't add "reliable backup" to your list. That item appears to be unavailable.
- I found several results for "how to improve awareness." His browsing history suggests he stopped at the loading screen.
- I can set a reminder to communicate, but I can't guarantee he'll share anything while it's still useful.
- Would you like a confidence booster? System analysis indicates that's the one resource he does not need.

**List title:** Voice command results
- <b>"Locate Beast":</b> checking first deaths, {{roast.firstDeaths}}.
- <b>"Check on teammates":</b> team kill count, {{roast.tk}}.
- <b>"Activate shield":</b> Montagne rounds, {{roast.montRounds}}. Results may disappoint.
- <b>"Open the plan":</b> file not found. Showing a folder named "wing it."

## 51. Hotel Review

**Heading:** One Star: Teammate Checked Out Early

**Paragraphs**
- We booked a five-stack and received a <b>{{roast.kd}} K/D</b>. The room for error was immediately full.
- Staff cited <b>{{roast.hours}} hours</b> of experience. None appeared to be working our shift.
- His checkout was prompt. First deaths on record: <b>{{roast.firstDeaths}}</b>. Great timing, wrong industry.
- Our room came with an excellent view of the consequences. We'd requested one featuring the objective.
- The concierge promised support, then pointed toward a person who was clearly looking in the opposite direction.
- Breakfast included a generous serving of excuses. We sent it back, but another round arrived automatically.

**List title:** Guest complaints
- <b>Security:</b> team kill count, {{roast.tk}}.
- <b>Backup service:</b> unavailable in a 1v3.
- <b>Would we stay again:</b> only on the opposing team.
- <b>Noise complaint:</b> confidence continued well after the supporting evidence checked out.

## 52. Municipal Notice

**Heading:** Road Closed to Beast's Comeback

**Paragraphs**
- Construction on a better K/D continues. Current progress: <b>{{roast.kd}}</b>.
- The project has used <b>{{roast.hours}} hours</b> and has not produced a usable lane.
- Residents report <b>{{roast.deaths}} deaths</b> along the route. Drivers should seek another teammate.
- Crews have placed bright markers around the intended route. Beast treated them as decoration and chose the washed-out bridge.
- We held a public meeting on his decision-making. It was adjourned when nobody could identify the process.
- Travelers should allow extra time for explanations, detours and the collapse of any assumption that he's covering them.

**List title:** Public notices
- <b>Early closures:</b> first deaths, {{roast.firstDeaths}}.
- <b>Hazard near workers:</b> team kill count, {{roast.tk}}.
- <b>Completion date:</b> don't ask.
- <b>Utility interruption:</b> communication may fail precisely when service is needed.

## 53. Bedtime Story

**Heading:** The Player Who Cried Clutch

**Paragraphs**
- Once upon a time, a player with a <b>{{roast.kd}} K/D</b> said, "Don't worry. I've got this." The villagers worried.
- He had wandered the land for <b>{{roast.hours}} hours</b>, collecting experience he never opened.
- Then three enemies appeared. In the tale of the <b>1v3</b>, the record is {{roast.clutchSentence}}
- The wise old owl suggested a careful approach. Our hero thanked him and took the loudest, most obvious path available.
- Every villager had a job. His was supposedly protection, though the picture book kept putting him somewhere unhelpful.
- By the final page, everyone learned an important lesson except the one person the story was written for.

**List title:** Moral of the story
- <b>Don't leave early:</b> first deaths, {{roast.firstDeaths}}.
- <b>Protect your friends:</b> team kill count, {{roast.tk}}.
- <b>Be honest:</b> "I've got this" needs supporting evidence.
- <b>Illustration:</b> a very certain smile beside a very uncertain plan.

## 54. Genie Wishes

**Heading:** Even the Genie Has Limits

**Paragraphs**
- First wish: improve the <b>{{roast.kd}} K/D</b>. The genie said he performs magic, not emergency reconstruction.
- Second wish: make <b>{{roast.hours}} hours</b> count. The genie asked for a supervisor.
- Third wish: win more rounds. The genie recommended wishing for different teammates.
- He asked to wish for more wishes. The genie checked his decision history and decided three was already irresponsible.
- The magic lamp offered a tutorial instead. He skipped it, preserving the tradition of declining available help.
- As a gesture of kindness, the genie granted the team stronger patience. Even that began cracking during the next explanation.

**List title:** Fine print
- <b>No rewinding:</b> first deaths, {{roast.firstDeaths}}.
- <b>No undoing friendly fire:</b> team kill count, {{roast.tk}}.
- <b>No shield miracles:</b> Montagne rounds, {{roast.montRounds}}.
- <b>Additional exclusion:</b> magic cannot turn volume into game sense.

## 55. Orchestra Review

**Heading:** A Symphony in Spectator Minor

**Paragraphs**
- The evening opened with a dramatic first death, a familiar theme repeated <b>{{roast.firstDeaths}}</b> times.
- The composer has practiced for <b>{{roast.hours}} hours</b>. Unfortunately, so has the problem.
- The finale reached a delicate <b>{{roast.kd}} K/D</b>, played very quietly out of embarrassment.
- The opening movement features confident footsteps, followed by the abrupt absence of anything resembling follow-through.
- During the quiet passage, you can hear a teammate inhale before choosing a more diplomatic word for "why?"
- The conductor tried to restore the rhythm, but one performer kept playing the strategy from an entirely different concert.

**List title:** Critic's notes
- <b>Brass section:</b> loud promises, weak delivery.
- <b>Strings:</b> someone has to pull a few to explain the roster spot.
- <b>Friendly fire solo:</b> team kill count, {{roast.tk}}.
- <b>Encore request:</b> withdrawn for the safety of everyone involved.

## 56. Magic Show

**Heading:** Watch the Teammate Disappear

**Paragraphs**
- Pick a teammate. Any teammate. If you picked Beast, now watch him disappear. First deaths: <b>{{roast.firstDeaths}}</b>.
- Nothing up his sleeve. Nothing in his <b>{{roast.kd}} K/D</b>, either.
- He's practiced for <b>{{roast.hours}} hours</b>, but still can't pull a winning plan from the hat.
- For this illusion, he places a coherent plan under a cloth. When he removes it, even the memory is gone.
- He invites a volunteer to trust him. The audience watches the exits and politely discovers prior commitments.
- A great magician never reveals his secrets. This act would benefit from revealing literally what any of it was supposed to do.

**List title:** Show program
- <b>Shield trick:</b> Montagne rounds, {{roast.montRounds}}.
- <b>Surprise act:</b> team kill count, {{roast.tk}}.
- <b>Grand illusion:</b> looking like reliable backup.
- <b>Disappearing deck:</b> every card marked "good idea" is somehow missing.

## 57. Bank Statement

**Heading:** Insufficient Eliminations

**Paragraphs**
- Career deposits: <b>{{roast.kills}} kills</b>. Career withdrawals: <b>{{roast.deaths}} deaths</b>. This account needs intervention.
- Your current interest rate is based on a <b>{{roast.kd}} K/D</b>. Nobody is interested.
- You've invested <b>{{roast.hours}} hours</b>. We cannot recommend this savings plan.
- We detected suspicious activity: several purchases of confidence with no corresponding delivery of skill.
- Your savings goal is "one reliable decision." At the current pace, we can't offer a meaningful completion estimate.
- Our advisor suggests diversifying. In this case, start by listening to someone other than the voice saying "push."

**List title:** Recent account alerts
- <b>Early withdrawal:</b> first deaths, {{roast.firstDeaths}}.
- <b>Internal fraud:</b> team kill count, {{roast.tk}}.
- <b>Credit for clutches:</b> application under heavy scrutiny.
- <b>Overdraft protection:</b> does not cover borrowing another teammate's highlight.

## 58. Lost and Found

**Heading:** Found: One Controller. Missing: Impact.

**Paragraphs**
- We've found plenty of evidence that he played: <b>{{roast.hours}} hours</b>. Finding his impact will take longer.
- Also recovered: one <b>{{roast.kd}} K/D</b>. Nobody has attempted to claim it.
- A heavily used shield is waiting at the desk. Montagne rounds: <b>{{roast.montRounds}}</b>, deaths: <b>{{roast.montDeaths}}</b>. It says it needs a minute.
- We found a headset capable of receiving advice. It appears the final delivery step was never completed.
- There's also a neatly folded game plan with no creases from actual use. Condition: practically brand new.
- Owners must describe their missing property before collecting it. For awareness, "I definitely had some" is not enough.

**List title:** Still missing
- <b>The player after spawn:</b> first deaths, {{roast.firstDeaths}}.
- <b>Target identification:</b> team kill count, {{roast.tk}}.
- <b>His 1v3 rescue plan:</b> description unavailable.
- <b>Claim ticket:</b> "I can explain" must be surrendered at the desk.

## 59. News Correction

**Heading:** Correction: We Overstated His Usefulness

**Paragraphs**
- An earlier lineup listed BeastGaming2002 as reinforcement. His <b>{{roast.kd}} K/D</b> suggests the label needs review.
- We also referred to his <b>{{roast.hours}} hours</b> as expertise. That was an assumption, and we regret it.
- {{roast.tkSentence}}
- A caption describing his movement as "calculated" should have read "occurred." We apologize for implying that work was shown.
- Our report attributed the plan to careful preparation. No documents have emerged, only a person saying it felt right.
- Readers should disregard any suggestion that confidence has been independently verified as useful information.

**List title:** Additional corrections
- <b>"Still with us":</b> check first deaths, {{roast.firstDeaths}}.
- <b>"Protected":</b> Montagne rounds, {{roast.montRounds}}, remain open to debate.
- <b>"Beast":</b> branding, not a performance assessment.
- <b>Editorial note:</b> "nearly" cannot support the weight of an entire headline.

## 60. Planetarium Show

**Heading:** A Journey to the Center of the Killfeed

**Paragraphs**
- Look up and you'll see <b>{{roast.deaths}} deaths</b>, forming the constellation Not Again.
- Nearby are <b>{{roast.kills}} kills</b>. You may need the stronger telescope to appreciate their influence.
- Scientists have observed this system for <b>{{roast.hours}} hours</b> without finding a stable orbit around the objective.
- The surface of this world is covered in craters, each marking the arrival of another poorly examined idea.
- A mysterious signal says "push now." Astronomers recommend studying it from a safe distance, such as another squad.
- We conclude tonight by searching for intelligent decision-making. Please be patient; space is extremely large.

**List title:** Astronomical events
- <b>Early disappearance:</b> first deaths, {{roast.firstDeaths}}.
- <b>Friendly collision:</b> team kill count, {{roast.tk}}.
- <b>Brightest object:</b> the death screen.
- <b>Gravitational anomaly:</b> every questionable angle pulls him directly toward it.

## 61. Closing Credits

**Heading:** And Introducing: Nobody's Backup

**Paragraphs**
- Starring a <b>{{roast.kd}} K/D</b>, with <b>{{roast.hours}} hours</b> in a performance nobody can explain.
- Early departure stunts performed repeatedly. First death count: <b>{{roast.firstDeaths}}</b>.
- No heroic ending was assumed during production. For the <b>1v3</b>, the record is {{roast.clutchSentence}}
- Dialogue coach credits go to whoever taught him to sound certain while giving absolutely nothing useful to work with.
- The continuity department couldn't explain how the plan changed direction between consecutive thoughts.
- No sequel was necessary, but ranked matchmaking operates without regard for artistic restraint.

**List title:** Special thanks
- <b>The shield:</b> for Montagne rounds, {{roast.montRounds}}.
- <b>The survivors:</b> team kill count, {{roast.tk}}. Stay safe.
- <b>The audience:</b> for watching what his team couldn't stop.
- <b>Blooper reel:</b> mistaken for the original cut because the footage is identical.

---

# Tier 2: Small change

### Total clutch losses
`{{clutches.total}}` is already on the page, but isn't a `roast.*` or `season.name` token. Add it to the client token map.
- "Clutches lost: <b>{{clutches.total}}</b>. At this point, 'clutch' is just the pedal he can't find."
- "He has <b>{{clutches.total}}</b> clutch losses on file. The comeback is still in development."

### Calendar holidays
Add an optional month-and-day field, such as `"date": "12-25"`, checked before `day` and rotation. Indented lines under a pin become its list items.
- **12-25, Season's Beatings:** "The enemy team asked for easy kills. Some wishes really do come true."
  **List title:** Holiday operating hours
  - <b>Silent night:</b> first deaths, {{roast.firstDeaths}}.
  - <b>Chestnuts roasting:</b> team kill count, {{roast.tk}}.
  - <b>Reopening January 1:</b> pending a miracle.
- **12-01, First Day of Suffering:** "New month, same K/D. The holidays started early for his teammates."
  **List title:** December damage report
  - <b>First deaths:</b> {{roast.firstDeaths}} and climbing under the mistletoe.
  - <b>Team kills:</b> {{roast.tk}} gifts nobody asked for.
  - <b>Hours logged:</b> {{roast.hours}} — HR has been notified.
- **12-05, Advent Calendar:** "He opened today's door. Behind it: another loss."
  **List title:** December progress
  - <b>Day 5 K/D:</b> still {{roast.kd}}.
  - <b>Doors remaining:</b> all of them, unfortunately.
- **12-10, Office Party:** "The only true love is queueing with BeastGaming2002."
  **List title:** Party report
  - <b>White elephant gift:</b> a loss, wrapped in humiliation.
  - <b>Caroling:</b> teammates singing him off voice chat.
- **12-15, Mid-December Meltdown:** "Somewhere, a therapist is charging extra for December."
  **List title:** Stocking status
  - <b>Losses this month:</b> enough coal to fill a stocking.
  - <b>Clutch attempts:</b> see you after the 0-4.
- **12-20, Holiday Countdown:** "Six days until Christmas. Five until his next 0-4."
  **List title:** Naughty list status
  - <b>Naughty list:</b> checked twice. Still there.
  - <b>Sugar plums:</b> he dreams of kills. He gets deaths.
- **12-24, Christmas Eve:** "The only thing naughty this Christmas is his aim."
  **List title:** Stocking stuffers
  - <b>Stocking stuffers:</b> {{roast.firstDeaths}} first deaths, all coal.
  - <b>Nice list:</b> Santa's route was missed entirely.
- **12-31, New Year, Same K/D:** "His resolution is to survive longer. The bar is on the floor, where he can easily reach it."
  **List title:** New Year's resolutions
  - <b>"Live longer":</b> first deaths, {{roast.firstDeaths}}.
  - <b>"Queue less":</b> still {{roast.hours}} hours and counting.
  - <b>"Team kill count stays at {{roast.tk}}":</b> this one we believe.
- **01-01, Fresh Start:** "New year, new him. The K/D would like a word: {{roast.kd}}."
  **List title:** January promises
  - <b>"This year I'll clutch":</b> see you in February.
  - <b>"First deaths reset":</b> unfortunately not. {{roast.firstDeaths}}.
  - <b>"New teammates":</b> the old ones still queue.
- **10-31, Horror Story:** "The scariest thing you can hear tonight: 'Beast is our last one alive.'"
  **List title:** Safety tips
  - <b>Don't answer the phone:</b> it's probably him, dead.
  - <b>Check under the bed:</b> that's where the 1v3 plans go.
  - <b>Friendly fire watch:</b> {{roast.tk}} team kills and counting.
- **02-14, Love Letter:** "Nobody gives to the enemy team like he does."
  **List title:** Valentine's day warnings
  - <b>Roses are red,</b> his K/D is {{roast.kd}}.
  - <b>Violets are blue,</b> first deaths: {{roast.firstDeaths}}.
  - <b>He loves you not.</b> Team kill count: {{roast.tk}}.
- **04-01, No Joke:** "We wanted to prank you with a fake K/D. The real one was funnier: {{roast.kd}}."
  **List title:** April fool's disclaimers
  - <b>This is not a drill:</b> it's just Tuesday with him.
  - <b>Nothing here is fake:</b> {{roast.deaths}} deaths are real.
  - <b>Happy April Fools:</b> the joke was thinking he'd improve.

### Weekday specials
Add an optional `weekday` field, calculated in Eastern time, and decide whether it beats a day pin. An optional title goes after the comma: `**Monday, Title:**`.
- **Monday, Morning Misery:** "You thought your week started badly. His teammates queued with him."
  **List title:** Monday briefing
  - <b>Commute:</b> spawn to spectator, {{roast.firstDeaths}} times.
  - <b>Standup:</b> he attended. Once.
  - <b>Afternoon:</b> team kill count, {{roast.tk}}.
- **Friday, Weekend Plans:** "Weekend plans: disappoint a whole new group of strangers."
  **List title:** Friday forecast
  - <b>Happy hour:</b> his K/D is {{roast.kd}}, yours isn't.
  - <b>Saturday plans:</b> another loss, statistically.
  - <b>Sunday:</b> he'll be fine. He always survives the weekend. In menus.
- **Sunday, The Day of Rest:** "A day of rest, which his crosshair has been observing all week."
  **List title:** Sunday schedule
  - <b>Church:</b> he has {{roast.hours}} hours of practice and missed the point.
  - <b>Naps:</b> he naps on the job, sometimes literally.
  - <b>Monday:</b> the cycle continues. First deaths: {{roast.firstDeaths}}.

---

# Tier 3: (complicated - can veto)

Weekly stats are loaded by a separate script on the page. I haven't seen `weekly.js` or `totals.js`, so these ratings are cautious. Some data may already be easy to reuse. Each idea also needs a fallback for missing data.

| Roast (complicated - can veto) | Trigger | Sample line | What it needs |
|---|---|---|---|
| Losing streak siren | Several straight losses | "This is no longer a streak. It's a residency." | Streak data and a threshold |
| He Won?! | Recent win | "A win was recorded. His teammates are being praised for their heavy lifting." | Latest match result |
| Yesterday's crime scene | Bad previous day | "Yesterday has been reviewed. We recommend not doing that again." | Daily stats, Eastern-time dates, no-match fallback |
| Gone quiet | No recent matches | "No matches lately. Ranked is enjoying the peace." | Reliable, fresh match data so a failed update isn't read as inactivity |
| Map of shame | Worst recent map | "He knows this map well. Mostly the floor." | Map ranking and minimum sample size |
| RP freefall | Net RP loss | "His rank is taking the stairs. All of them. Face first." | Weekly RP total |
| Zero-kill special | Match with no kills | "A perfectly peaceful performance. Nobody on the other team was harmed." | Per-match checks |
| Redemption mode | Positive weekly K/D | "A good week. Authorities are investigating." | A second set of copy |
| Daily shuffle | Mix paragraphs and bullets | "Same disappointment, new arrangement." | Seeded selection and rules against clashing jokes |
