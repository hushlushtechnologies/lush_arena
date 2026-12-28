import { Effects } from "@/components/site/effects";
import { About, Games, Gate, Guide, How, Last, Next, Originals, Plans, Today, Versus, Who3D, words } from "@/components/site/sections";
import { getMe } from "@/lib/server";
import { catalogue, plans, questions, slim } from "@/lib/site/data";

export default async function Home() {
  const [w, me, all, offers, faqs] = await Promise.all([words(), getMe(), catalogue(), plans(), questions()]);
  const games = all.map(slim), signedIn = Boolean(me);
  return (
    <main id="main" className="home">
      <Gate w={w} open={games.filter((g) => g.live).length} signedIn={signedIn} />
      <Guide w={w} games={games} />
      <Today w={w} games={all} signedIn={signedIn} />
      <Originals w={w} games={all} />
      <Who3D w={w} games={games} />
      <Games w={w} games={games} />
      <How w={w} />
      <Versus w={w} signedIn={signedIn} />
      <Plans w={w} plans={offers} />
      <Next w={w} games={games} />
      <About w={w} games={games} faqs={faqs} />
      <Last w={w} signedIn={signedIn} />
      <Effects />
    </main>
  );
}
