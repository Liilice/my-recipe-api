import { TextStyle } from 'react-native';

// Un fichier de police par graisse : on choisit la graisse avec `fontFamily`,
// pas avec `fontWeight` (sinon iOS et Android peuvent afficher une fausse graisse).
export const FONTS = {
  // Young Serif : titres d'écran, de fiche, de section, noms de recettes sur les vignettes.
  titre: 'YoungSerif-Regular',

  // Nunito Sans : tout le reste.
  texte: 'NunitoSans-Regular', // 400
  texteMedium: 'NunitoSans-Medium', // 500
  texteSemiBold: 'NunitoSans-SemiBold', // 600
  texteBold: 'NunitoSans-Bold', // 700 : boutons, onglets
  texteExtraBold: 'NunitoSans-ExtraBold', // 800 : chiffres, titres d'étape
};

// Tailles de la charte Braise. Rien en dessous de `petit`.
export const FONT_SIZES = {
  titreEcran: 44,
  titreFiche: 34,
  titreSection: 24,
  titreCarrousel: 23,
  chiffre: 22,
  titreEtape: 19,
  titreCarte: 18,
  corps: 16.5,
  petit: 12.5,
};

// Pour les quantités et les minuteurs : tous les chiffres ont la même largeur,
// donc rien ne bouge quand un minuteur défile.
export const TABULAR_NUMS: TextStyle = { fontVariant: ['tabular-nums'] };

// En React Native, lineHeight est en pixels, pas un multiple de la taille :
// la charte donne « 1,12 », on calcule donc taille × 1,12.
const style = (
  fontFamily: string,
  fontSize: number,
  interligne: number,
): TextStyle => ({ fontFamily, fontSize, lineHeight: Math.round(fontSize * interligne) });

// Styles de texte prêts à l'emploi : <Text style={TEXT_STYLES.titreCarte}>
export const TEXT_STYLES = {
  titreEcran: style(FONTS.titre, FONT_SIZES.titreEcran, 1.02),
  titreFiche: style(FONTS.titre, FONT_SIZES.titreFiche, 1.05),
  titreSection: style(FONTS.titre, FONT_SIZES.titreSection, 1.1),
  titreCarte: style(FONTS.titre, FONT_SIZES.titreCarte, 1.12),
  titreCarrousel: style(FONTS.titre, FONT_SIZES.titreCarrousel, 1.12),
  chiffre: { ...style(FONTS.texteExtraBold, FONT_SIZES.chiffre, 1.1), ...TABULAR_NUMS },
  titreEtape: style(FONTS.texteExtraBold, FONT_SIZES.titreEtape, 1.2),
  corps: style(FONTS.texte, FONT_SIZES.corps, 1.45),
} satisfies Record<string, TextStyle>;
