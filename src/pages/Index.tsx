import { KurashScoreboard } from '@/components/KurashScoreboard';
import { Helmet } from 'react-helmet-async';

const Index = () => {
  return (
    <>
      <Helmet>
        <title>Kurash Digital Scoreboard | Official Competition Scoring</title>
        <meta name="description" content="Professional digital scoreboard for Kurash competitions with official scoring rules, JAZU timing, and penalty tracking." />
      </Helmet>
      <KurashScoreboard />
    </>
  );
};

export default Index;
