import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Check, ChevronLeft, Ellipsis, Heart, Play } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { getRecipe } from '../services/recipeService';
import { useApi } from '../hooks/useApi';
import { Ingredient, Instruction } from '../api/types';
import { COLORS } from '../constant/colors';
import {
  FONTS,
  FONT_SIZES,
  TABULAR_NUMS,
  TEXT_STYLES,
} from '../constant/fonts';

const HERO_HEIGHT = 420;

type Props = NativeStackScreenProps<RootStackParamList, 'RecipeDetail'>;
type Tab = 'ingredients' | 'etapes';

const RecipeDetailScreen = ({ route, navigation }: Props) => {
  const { id } = route.params;
  const fetchRecipe = useCallback(() => getRecipe(id), [id]);
  const { data: recipe, loading, error } = useApi(fetchRecipe);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('ingredients');

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.braise} />
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error ?? 'Recette introuvable.'}</Text>
        <Pressable onPress={navigation.goBack}>
          <Text style={styles.link}>Retour</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 75 }}
      >
        <View style={styles.hero}>
          {recipe.thumbnail_url && (
            <Image
              source={{ uri: recipe.thumbnail_url }}
              alt={recipe.title}
              style={StyleSheet.absoluteFill}
            />
          )}
        </View>

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>{recipe.title}</Text>

          <View style={styles.stats}>
            <Stat value={recipe.instructions.length} label="étapes" />
            <Stat value={recipe.ingredients.length} label="ingrédients" />
          </View>

          <View style={styles.segmented}>
            <Segment
              label="Ingrédients"
              active={tab === 'ingredients'}
              onPress={() => setTab('ingredients')}
            />
            <Segment
              label="Étapes"
              active={tab === 'etapes'}
              onPress={() => setTab('etapes')}
            />
          </View>

          {tab === 'ingredients' ? (
            <IngredientList ingredients={recipe.ingredients} />
          ) : (
            <StepList instructions={recipe.instructions} />
          )}
        </View>
      </ScrollView>

      <View style={[styles.topButtons, { top: insets.top + 4 }]}>
        <Pressable
          onPress={navigation.goBack}
          style={styles.roundButton}
          accessibilityRole="button"
          accessibilityLabel="Retour"
        >
          <ChevronLeft color={COLORS.encre} size={24} />
        </Pressable>
        <Pressable
          style={styles.roundButton}
          accessibilityRole="button"
          accessibilityLabel="Plus d'options"
        >
          <Ellipsis color={COLORS.encre} size={22} />
        </Pressable>
      </View>

      <View style={[styles.bottomBar, { bottom: insets.bottom }]}>
        {tab === 'etapes' ? (
          <Pressable style={styles.cookButton} accessibilityRole="button">
            <Heart color="#FFFFFF" fill="#FFFFFF" size={18} />
            <Text style={styles.cookLabel}>Sauvegarder</Text>
          </Pressable>
        ) : (
          <Pressable
            style={styles.favoriteButton}
            accessibilityRole="button"
            accessibilityLabel="Ajouter aux favoris"
          >
            <Heart color={COLORS.encre} size={22} />
          </Pressable>
        )}
        {tab === 'ingredients' && (
          <Pressable
            style={styles.cookButton}
            accessibilityRole="button"
            onPress={() => setTab('etapes')}
          >
            <Play color="#FFFFFF" fill="#FFFFFF" size={18} />
            <Text style={styles.cookLabel}>Cuisiner</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

export default RecipeDetailScreen;

// --- Petits composants de l'écran ---

const Stat = ({ value, label }: { value: number; label: string }) => (
  <View style={styles.statCard}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const Segment = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="tab"
    accessibilityState={{ selected: active }}
    style={[styles.segment, active && styles.segmentActive]}
  >
    <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
      {label}
    </Text>
  </Pressable>
);

const formatQuantity = ({ quantity, mesure }: Ingredient) =>
  [quantity, mesure].filter(part => part !== null && part !== '').join(' ');

const IngredientList = ({ ingredients }: { ingredients: Ingredient[] }) => {
  // Positions des ingrédients cochés.
  const [checked, setChecked] = useState<Set<number>>(new Set());

  const toggle = (index: number) =>
    setChecked(previous => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });

  return (
    <View style={styles.listCard}>
      {ingredients.map((ingredient, index) => {
        const isChecked = checked.has(index);
        return (
          <Pressable
            key={index}
            onPress={() => toggle(index)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isChecked }}
            style={[styles.ingredientRow, index > 0 && styles.rowSeparator]}
          >
            <View
              style={[styles.checkbox, isChecked && styles.checkboxChecked]}
            >
              {isChecked && <Check color="#FFFFFF" size={16} strokeWidth={3} />}
            </View>
            <Text
              style={[
                styles.ingredientName,
                isChecked && styles.ingredientDone,
              ]}
            >
              {ingredient.name}
            </Text>
            <Text style={styles.quantity}>{formatQuantity(ingredient)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const StepList = ({ instructions }: { instructions: Instruction[] }) => (
  <View style={styles.steps}>
    {instructions.map((instruction, index) => (
      <View key={index} style={styles.stepCard}>
        <Text style={styles.stepTitle}>
          Étape {instruction.step ?? index + 1}
        </Text>
        <Text style={styles.stepText}>{instruction.text}</Text>
        {instruction.image_url && (
          <Image
            source={{ uri: instruction.image_url }}
            alt={`Étape ${instruction.step ?? index + 1}`}
            style={styles.stepImage}
          />
        )}
      </View>
    ))}
  </View>
);

// --- Styles ---

const cardShadow = '0 4px 14px rgba(58, 33, 23, 0.06)';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.fond,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 20,
    backgroundColor: COLORS.fond,
  },
  errorText: {
    ...TEXT_STYLES.corps,
    color: COLORS.encre,
    textAlign: 'center',
  },
  link: {
    fontFamily: FONTS.texteBold,
    fontSize: FONT_SIZES.corps,
    color: COLORS.braise,
  },

  hero: {
    height: HERO_HEIGHT,
    backgroundColor: COLORS.encre,
  },
  sheet: {
    marginTop: -32,
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: COLORS.fond,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.encreVoile,
    marginBottom: 16,
  },
  title: {
    ...TEXT_STYLES.titreFiche,
    color: COLORS.encre,
    marginBottom: 20,
  },

  stats: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 20,
    backgroundColor: COLORS.creme,
    boxShadow: cardShadow,
  },
  statValue: {
    ...TEXT_STYLES.chiffre,
    color: COLORS.encre,
  },
  statLabel: {
    fontFamily: FONTS.texte,
    fontSize: 14,
    color: COLORS.encreDouce,
  },

  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    backgroundColor: COLORS.encreVoile,
    marginBottom: 16,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 999,
  },
  segmentActive: {
    backgroundColor: COLORS.creme,
    boxShadow: cardShadow,
  },
  segmentLabel: {
    fontFamily: FONTS.texteBold,
    fontSize: FONT_SIZES.corps,
    color: COLORS.encreDouce,
  },
  segmentLabelActive: {
    color: COLORS.braise,
  },

  listCard: {
    borderRadius: 24,
    backgroundColor: COLORS.creme,
    boxShadow: cardShadow,
    overflow: 'hidden',
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowSeparator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(58, 33, 23, 0.15)',
    marginLeft: 50,
    paddingLeft: 0,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(58, 33, 23, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.braise,
    borderColor: COLORS.braise,
  },
  ingredientName: {
    ...TEXT_STYLES.corps,
    flex: 1,
    color: COLORS.encre,
  },
  ingredientDone: {
    color: COLORS.encreDouce,
    textDecorationLine: 'line-through',
  },
  quantity: {
    fontFamily: FONTS.texteExtraBold,
    fontSize: FONT_SIZES.corps,
    color: COLORS.braise,
    ...TABULAR_NUMS,
  },

  steps: {
    gap: 12,
  },
  stepCard: {
    gap: 6,
    padding: 16,
    borderRadius: 24,
    backgroundColor: COLORS.creme,
    boxShadow: cardShadow,
  },
  stepTitle: {
    ...TEXT_STYLES.titreEtape,
    color: COLORS.braise,
  },
  stepText: {
    ...TEXT_STYLES.corps,
    color: COLORS.encre,
  },
  stepImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
    marginTop: 8,
  },

  topButtons: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 249, 243, 0.75)',
  },

  bottomBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    gap: 12,
  },
  favoriteButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.creme,
    boxShadow: '0 6px 18px rgba(58, 33, 23, 0.12)',
  },
  cookButton: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundImage: `linear-gradient(to right, ${COLORS.braiseVive}, ${COLORS.braise})`,
    boxShadow: '0 6px 18px rgba(194, 72, 27, 0.3)',
  },
  cookLabel: {
    fontFamily: FONTS.texteBold,
    fontSize: FONT_SIZES.titreEtape,
    color: '#FFFFFF',
  },
});
