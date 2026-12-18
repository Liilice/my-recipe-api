import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  FlatList,
} from 'react-native';
import RecipeCard from '../components/RecipeCard';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApi } from '../hooks/useApi';
import { getRecipes } from '../services/recipeService';
import { Heart } from 'lucide-react-native';
import { COLORS } from '../constant/colors';
import { useState } from 'react';
import { TEXT_STYLES } from '../constant/fonts';

const RecipeScreen = () => {
  const { data: recipes, loading, error } = useApi(getRecipes);
  const [text, onChangeText] = useState('Useless Text');

  if (loading) {
    return <ActivityIndicator size="large" />;
  }
  return (
    // edges : pas de marge en bas, la liste défile sous la barre d'onglets flottante.
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={TEXT_STYLES.titreEcran}>Mes recettes</Text>
        <Heart color={COLORS.braise} fill={COLORS.braise} />
      </View>
      <TextInput
        style={styles.input}
        onChangeText={onChangeText}
        value={text}
      />
      <FlatList
        data={recipes ?? []}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <RecipeCard recipe={item} />
          </View>
        )}
        keyExtractor={item => item.id.toString()}
      />
    </SafeAreaView>
  );
};

export default RecipeScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.fond,
    paddingHorizontal: 20,
  },
  header: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  input: {
    height: 40,
    borderWidth: 1,
    marginVertical: 15,
    padding: 10,
  },
  list: {
    gap: 12,
    paddingBottom: 110,
  },
  row: {
    gap: 12,
  },
  cell: {
    flex: 0.5,
  },
});
