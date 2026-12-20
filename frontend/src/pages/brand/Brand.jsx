// The public brand guide.
import Footer from '../../components/layout/Footer.jsx';
import Opening from './Opening.jsx';
import Construction from './Construction.jsx';
import Versions from './Versions.jsx';
import Rules from './Rules.jsx';
import Colours from './Colours.jsx';
import Type from './Type.jsx';
import { Motion, Voice } from './MotionAndVoice.jsx';

export default function Brand() {
  return (
    <>
      <title>The brand, KADAM</title>
      <main>
        <Opening />
        <Construction />
        <Versions />
        <Rules />
        <Colours />
        <Type />
        <Motion />
        <Voice />
      </main>
      <Footer />
    </>
  );
}
