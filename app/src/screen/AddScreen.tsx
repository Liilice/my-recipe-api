import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { Camera } from 'lucide-react-native';
import { TabParamList } from '../navigation/types';
import { COLORS } from '../constant/colors';
import { FONTS, FONT_SIZES, TEXT_STYLES } from '../constant/fonts';

type Props = BottomTabScreenProps<TabParamList, 'Add'>;

const AddScreen = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      {/* En-tête : le fond crème monte jusqu'en haut de l'écran */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <Pressable
            onPress={() => navigation.navigate('Recipe')}
            accessibilityRole="button"
            hitSlop={12}
            style={styles.headerSide}
          >
            <Text style={styles.cancel}>Annuler</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Nouvelle recette</Text>
          {/* Même largeur que « Annuler », pour que le titre reste centré */}
          <View style={styles.headerSide} />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cameraCircle}>
          <Camera color="#FFFFFF" size={36} strokeWidth={2} />
        </View>

        <Text style={styles.title}>Ajoutez une infographie</Text>
        <Text style={styles.subtitle}>
          Elle est lue automatiquement : vous n’avez plus qu’à vérifier.
        </Text>

        <View style={styles.buttons}>
          {/* TODO : ouvrir la galerie */}
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.buttonPrimary, pressed && styles.pressed]}
          >
            <Text style={[styles.buttonLabel, styles.buttonLabelPrimary]}>
              Choisir une image
            </Text>
          </Pressable>

          {/* TODO : ouvrir l'appareil photo */}
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.buttonSecondary, pressed && styles.pressed]}
          >
            <Text style={[styles.buttonLabel, styles.buttonLabelSecondary]}>
              Prendre une photo
            </Text>
          </Pressable>

          {/* TODO : formulaire vide */}
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.buttonTertiary, pressed && styles.pressed]}
          >
            <Text style={styles.buttonLabel}>Remplir sans image</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export default AddScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.fond,
  },

  header: {
    backgroundColor: COLORS.creme,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(58, 33, 23, 0.15)',
  },
  headerContent: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  headerSide: {
    width: 80,
  },
  cancel: {
    fontFamily: FONTS.texteBold,
    fontSize: FONT_SIZES.corps,
    color: COLORS.braise,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.titre,
    fontSize: FONT_SIZES.titreEtape,
    color: COLORS.encre,
  },

  card: {
    margin: 20,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 28,
    borderRadius: 32,
    alignItems: 'center',
    backgroundColor: COLORS.creme,
    boxShadow: '0 6px 20px rgba(58, 33, 23, 0.06)',
  },
  cameraCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: `linear-gradient(135deg, ${COLORS.braiseVive}, ${COLORS.braise})`,
    // Halo braise autour du cercle
    boxShadow: '0 10px 28px rgba(194, 72, 27, 0.3)',
    marginBottom: 22,
  },
  title: {
    ...TEXT_STYLES.titreSection,
    color: COLORS.encre,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    ...TEXT_STYLES.corps,
    color: COLORS.encreDouce,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 24,
  },

  buttons: {
    alignSelf: 'stretch',
    gap: 10,
  },
  button: {
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: {
    backgroundImage: `linear-gradient(135deg, ${COLORS.braiseVive}, ${COLORS.braise})`,
  },
  buttonSecondary: {
    backgroundColor: COLORS.braisePale,
  },
  buttonTertiary: {
    backgroundColor: COLORS.creme,
    boxShadow: '0 4px 14px rgba(58, 33, 23, 0.08)',
  },
  buttonLabel: {
    fontFamily: FONTS.texteBold,
    fontSize: FONT_SIZES.corps,
    color: COLORS.encre,
  },
  buttonLabelPrimary: {
    color: '#FFFFFF',
  },
  buttonLabelSecondary: {
    color: COLORS.braise,
  },
  pressed: {
    opacity: 0.85,
  },
});
