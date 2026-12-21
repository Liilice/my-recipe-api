import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Minus, Plus, X } from 'lucide-react-native';
import { Ingredient, Instruction, Recipe } from '../api/types';
import { COLORS } from '../constant/colors';
import {
  FONTS,
  FONT_SIZES,
  TABULAR_NUMS,
  TEXT_STYLES,
} from '../constant/fonts';

// Ce que le formulaire renvoie : seulement les champs modifiables.
export type RecipeFormValues = Pick<
  Recipe,
  'title' | 'description' | 'ingredients' | 'instructions'
>;

type Props = {
  recipe: RecipeFormValues & { thumbnail_url?: string | null };
  title: string; // « Nouvelle recette », « Modifier la recette »…
  submitLabel: string; // « Ajouter », « Enregistrer »…
  onSubmit: (values: RecipeFormValues) => Promise<void> | void;
  onCancel: () => void;
};

/**
 * Formulaire de recette réutilisable : création (après l'analyse de l'image)
 * et modification d'une recette existante.
 * Il garde sa propre copie de la recette : rien n'est envoyé avant « Ajouter ».
 */
const RecipeForm = ({
  recipe,
  title,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) => {
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<RecipeFormValues>({
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients,
    instructions: recipe.instructions,
  });
  const [saving, setSaving] = useState(false);

  // --- Ingrédients ---
  const updateIngredient = (index: number, changes: Partial<Ingredient>) =>
    setValues(v => ({
      ...v,
      ingredients: v.ingredients.map((ing, i) =>
        i === index ? { ...ing, ...changes } : ing,
      ),
    }));

  const removeIngredient = (index: number) =>
    setValues(v => ({
      ...v,
      ingredients: v.ingredients.filter((_, i) => i !== index),
    }));

  const addIngredient = () =>
    setValues(v => ({
      ...v,
      ingredients: [
        ...v.ingredients,
        { quantity: 0, mesure: '', name: '', image_url: null },
      ],
    }));

  // --- Étapes ---
  // Après un ajout ou une suppression, on renumérote : step = position + 1.
  const renumber = (list: Instruction[]) =>
    list.map((ins, i) => ({ ...ins, step: i + 1 }));

  const updateInstruction = (index: number, changes: Partial<Instruction>) =>
    setValues(v => ({
      ...v,
      instructions: v.instructions.map((ins, i) =>
        i === index ? { ...ins, ...changes } : ins,
      ),
    }));

  const removeInstruction = (index: number) =>
    setValues(v => ({
      ...v,
      instructions: renumber(v.instructions.filter((_, i) => i !== index)),
    }));

  const addInstruction = () =>
    setValues(v => ({
      ...v,
      instructions: renumber([
        ...v.instructions,
        { step: 0, text: '', image_url: null },
      ]),
    }));

  const submit = async () => {
    setSaving(true);
    try {
      await onSubmit(values);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      {/* En-tête : Annuler | titre | Ajouter */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <Pressable onPress={onCancel} hitSlop={12} style={styles.headerSide}>
            <Text style={styles.headerAction}>Annuler</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{title}</Text>
          <Pressable
            onPress={submit}
            disabled={saving}
            hitSlop={12}
            style={[styles.headerSide, styles.headerSideRight]}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.braise} />
            ) : (
              <Text style={styles.headerAction}>{submitLabel}</Text>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {recipe.thumbnail_url && (
          <Image
            source={{ uri: recipe.thumbnail_url }}
            style={styles.thumbnail}
          />
        )}

        {/* --- Recette --- */}
        <Text style={styles.sectionLabel}>Recette</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Titre</Text>
            <TextInput
              style={styles.rowInput}
              value={values.title}
              onChangeText={text => setValues(v => ({ ...v, title: text }))}
              placeholder="Nom de la recette"
              placeholderTextColor={COLORS.encreDouce}
            />
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>Description</Text>
            <TextInput
              style={styles.rowInput}
              value={values.description}
              onChangeText={text =>
                setValues(v => ({ ...v, description: text }))
              }
              placeholder="Quelques mots"
              placeholderTextColor={COLORS.encreDouce}
              multiline
            />
          </View>
        </View>

        {/* --- Ingrédients --- */}
        <Text style={styles.sectionLabel}>Ingrédients</Text>
        <View style={styles.card}>
          {values.ingredients.map((ing, index) => {
            const missingQty = !ing.quantity;
            return (
              <View key={index} style={styles.row}>
                <TextInput
                  style={[styles.qty, missingQty && styles.missing]}
                  // On édite la quantité comme du texte, on la stocke en nombre
                  value={ing.quantity ? String(ing.quantity) : ''}
                  onChangeText={text =>
                    updateIngredient(index, {
                      quantity: Number(text.replace(',', '.')) || 0,
                    })
                  }
                  placeholder="Qté"
                  placeholderTextColor={COLORS.encreDouce}
                  keyboardType="decimal-pad"
                />
                <TextInput
                  style={styles.mesure}
                  value={ing.mesure}
                  onChangeText={text =>
                    updateIngredient(index, { mesure: text })
                  }
                  placeholder="unité"
                  placeholderTextColor={COLORS.encreDouce}
                />
                <TextInput
                  style={styles.ingName}
                  value={ing.name}
                  onChangeText={text => updateIngredient(index, { name: text })}
                  placeholder="Ingrédient"
                  placeholderTextColor={COLORS.encreDouce}
                />
                <RemoveButton
                  onPress={() => removeIngredient(index)}
                  label={`Supprimer ${ing.name || 'cet ingrédient'}`}
                />
              </View>
            );
          })}
          <AddButton label="Ajouter un ingrédient" onPress={addIngredient} />
        </View>

        {/* --- Étapes --- */}
        <Text style={styles.sectionLabel}>Étapes</Text>
        {values.instructions.map((ins, index) => (
          <View key={index} style={[styles.card, styles.stepCard]}>
            <View style={styles.stepHeader}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>Étape {ins.step}</Text>
              </View>
              <RemoveButton
                onPress={() => removeInstruction(index)}
                label={`Supprimer l'étape ${ins.step}`}
              />
            </View>

            {ins.image_url && (
              <View style={styles.stepImageWrap}>
                <Image
                  source={{ uri: ins.image_url }}
                  style={styles.stepImage}
                />
                <Pressable
                  onPress={() => updateInstruction(index, { image_url: null })}
                  accessibilityLabel="Retirer la photo"
                  hitSlop={8}
                  style={styles.removeImage}
                >
                  <X color="#FFFFFF" size={14} strokeWidth={3} />
                </Pressable>
              </View>
            )}

            <TextInput
              style={styles.stepInput}
              value={ins.text}
              onChangeText={text => updateInstruction(index, { text })}
              placeholder="Décrivez l'étape"
              placeholderTextColor={COLORS.encreDouce}
              multiline
            />
          </View>
        ))}
        <View style={styles.card}>
          <AddButton label="Ajouter une étape" onPress={addInstruction} />
        </View>
      </ScrollView>
    </View>
  );
};

export default RecipeForm;

// Petit rond braise « – »
const RemoveButton = ({
  onPress,
  label,
}: {
  onPress: () => void;
  label: string;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={8}
    style={styles.removeButton}
  >
    <Minus color="#FFFFFF" size={16} strokeWidth={3} />
  </Pressable>
);

// Ligne « + Ajouter … »
const AddButton = ({
  onPress,
  label,
}: {
  onPress: () => void;
  label: string;
}) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={styles.addRow}>
    <View style={styles.addIcon}>
      <Plus color="#FFFFFF" size={14} strokeWidth={3} />
    </View>
    <Text style={styles.addLabel}>{label}</Text>
  </Pressable>
);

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
  headerSideRight: {
    alignItems: 'flex-end',
  },
  headerAction: {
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

  content: {
    padding: 20,
  },
  thumbnail: {
    width: '100%',
    height: 260,
    borderRadius: 24,
    backgroundColor: COLORS.encreVoile,
  },
  sectionLabel: {
    fontFamily: FONTS.texteBold,
    fontSize: FONT_SIZES.petit + 1,
    color: COLORS.encreDouce,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: COLORS.creme,
    borderRadius: 24,
    paddingHorizontal: 16,
    boxShadow: '0 4px 14px rgba(58, 33, 23, 0.06)',
  },

  // Une ligne de formulaire, séparée de la suivante par un trait fin
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(58, 33, 23, 0.15)',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    ...TEXT_STYLES.corps,
    width: 100,
    color: COLORS.encreDouce,
  },
  rowInput: {
    ...TEXT_STYLES.corps,
    flex: 1,
    color: COLORS.encre,
    paddingVertical: 12,
  },

  qty: {
    ...TEXT_STYLES.corps,
    ...TABULAR_NUMS,
    width: 52,
    fontFamily: FONTS.texteBold,
    color: COLORS.encre,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 8,
  },
  // Quantité manquante : fond ocre pâle pour attirer l'œil
  missing: {
    backgroundColor: 'rgba(154, 91, 0, 0.15)',
  },
  mesure: {
    ...TEXT_STYLES.corps,
    width: 90,
    color: COLORS.encre,
    paddingVertical: 12,
  },
  ingName: {
    ...TEXT_STYLES.corps,
    flex: 1,
    color: COLORS.encre,
    paddingVertical: 12,
  },

  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.braise,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 56,
  },
  addIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.braiseVive,
  },
  addLabel: {
    fontFamily: FONTS.texteSemiBold,
    fontSize: FONT_SIZES.corps,
    color: COLORS.braise,
  },

  stepCard: {
    paddingVertical: 14,
    marginBottom: 12,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stepBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: COLORS.braisePale,
  },
  stepBadgeText: {
    fontFamily: FONTS.texteExtraBold,
    fontSize: FONT_SIZES.petit + 1,
    color: COLORS.braise,
  },
  stepImageWrap: {
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  stepImage: {
    width: 180,
    height: 130,
    borderRadius: 16,
    backgroundColor: COLORS.encreVoile,
  },
  removeImage: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  stepInput: {
    ...TEXT_STYLES.corps,
    color: COLORS.encre,
    minHeight: 48,
    textAlignVertical: 'top', // Android : texte en haut du champ multiligne
  },
});
