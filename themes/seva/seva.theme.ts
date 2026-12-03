// The seva theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in seva.settings.json and the generated seva.settings.ts;
// change them with `astryx experimental theme editor set seva ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {sevaSettings} from './seva.settings';

export const sevaTheme = defineTheme({
  extends: sevaSettings,
  name: 'seva',
  components: {
    button: {
      // The centre's main call to action opens WhatsApp. India green from the success seed (#138808),
      // with the text colour the editor already checked for 4.5:1 on that fill.
      'variant:whatsapp': {
        backgroundColor: 'var(--color-success)',
        color: 'var(--color-on-success)',
      },
    },
  },
});
