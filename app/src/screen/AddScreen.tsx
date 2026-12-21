import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Camera } from 'lucide-react-native';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { COLORS } from '../constant/colors';
import { FONTS, FONT_SIZES, TEXT_STYLES } from '../constant/fonts';
import {
  Asset,
  ImagePickerResponse,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import {
  createRecipe,
  deleteRecipe,
  updateRecipe,
} from '../services/recipeService';
import RecipeForm, { RecipeFormValues } from '../components/RecipeForm';
import { useRef, useState } from 'react';
import { Recipe } from '../api/types';

// Add est un onglet, comme RecipeScreen. Mais il ouvre aussi la fiche
// RecipeDetail, qui est dans le Stack parent : CompositeScreenProps
// donne à `navigation` les routes des deux navigateurs.
type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Add'>,
  NativeStackScreenProps<RootStackParamList>
>;

const AddScreen = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const [image, setImage] = useState<Asset | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const analyze = async (result: ImagePickerResponse) => {
    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert(
        'Erreur',
        result.errorMessage ?? 'Impossible d’ouvrir l’image',
      );
      return;
    }
    const asset = result.assets?.[0];
    if (!asset) return;

    setImage(asset);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await createRecipe(asset, controller.signal);
      setRecipe(res.recipe);
      console.log('resultat', res);
      if (res.recipe) setImage(null);
      // TODO : aller vers l'écran de vérification de la recette
    } catch (e) {
      if (!controller.signal.aborted) {
        Alert.alert('Lecture impossible', (e as Error).message);
      }
    } finally {
      abortRef.current = null;
      setImage(null);
    }
  };

  const takePhoto = async () => {
    analyze(
      await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        saveToPhotos: false,
      }),
    );
  };

  const handleChooseImage = async () => {
    analyze(
      await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      }),
    );
  };

  const stop = () => abortRef.current?.abort();

  const header = (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.headerContent}>
        <Text style={styles.headerTitle}>Nouvelle recette</Text>
      </View>
    </View>
  );

  // « Ajouter » : on enregistre les corrections puis on ouvre la fiche
  const save = async (values: RecipeFormValues) => {
    if (!recipe) return;
    try {
      await updateRecipe(recipe.id, values);
      setRecipe(null);
      navigation.navigate('RecipeDetail', { id: recipe.id });
    } catch (e) {
      Alert.alert('Enregistrement impossible', (e as Error).message);
    }
  };

  if (recipe) {
    return (
      <RecipeForm
        key={recipe.id}
        recipe={recipe}
        title="Nouvelle recette"
        submitLabel="Ajouter"
        onSubmit={save}
        onCancel={() => {
          deleteRecipe(recipe.id);
          setRecipe(null);
        }}
      />
    );
  }

  if (image) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.analyzingCard}>
          <Image
            source={{ uri: image.uri }}
            style={styles.preview}
            resizeMode="cover"
          />
          <View style={styles.analyzingBody}>
            <View style={styles.analyzingRow}>
              <ActivityIndicator color={COLORS.braise} />
              <Text style={styles.analyzingTitle}>Lecture en cours…</Text>
            </View>
            <Text style={styles.analyzingText}>
              Titre, ingrédients, étapes, durées et photos. Comptez 20 secondes
              à une minute.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={stop}
              style={({ pressed }) => [
                styles.button,
                styles.buttonTertiary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.buttonLabel}>Arrêter</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  if (recipe) {
  }

  return (
    <View style={styles.screen}>
      {header}

      <View style={styles.card}>
        <View style={styles.cameraCircle}>
          <Camera color="#FFFFFF" size={36} strokeWidth={2} />
        </View>

        <Text style={styles.title}>Ajoutez une infographie</Text>
        <Text style={styles.subtitle}>
          Elle est lue automatiquement : vous n’avez plus qu’à vérifier.
        </Text>

        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.button,
              styles.buttonPrimary,
              pressed && styles.pressed,
            ]}
            onPress={handleChooseImage}
          >
            <Text style={[styles.buttonLabel, styles.buttonLabelPrimary]}>
              Choisir une image
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.button,
              styles.buttonSecondary,
              pressed && styles.pressed,
            ]}
            onPress={takePhoto}
          >
            <Text style={[styles.buttonLabel, styles.buttonLabelSecondary]}>
              Prendre une photo
            </Text>
          </Pressable>

          {/* TODO : formulaire vide */}
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.button,
              styles.buttonTertiary,
              pressed && styles.pressed,
            ]}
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

  // --- Écran « Lecture en cours… » ---
  analyzingCard: {
    margin: 20,
    borderRadius: 32,
    overflow: 'hidden', // l'image suit les coins arrondis
    backgroundColor: COLORS.creme,
    boxShadow: '0 6px 20px rgba(58, 33, 23, 0.06)',
  },
  preview: {
    width: '100%',
    height: 300,
    backgroundColor: COLORS.encreVoile,
  },
  analyzingBody: {
    padding: 20,
  },
  analyzingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  analyzingTitle: {
    ...TEXT_STYLES.titreSection,
    color: COLORS.encre,
  },
  analyzingText: {
    ...TEXT_STYLES.corps,
    color: COLORS.encreDouce,
    marginBottom: 20,
  },
});
