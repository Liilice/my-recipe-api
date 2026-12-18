import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApi } from '../hooks/useApi';
import { getRecipes } from '../services/recipeService';

const RecipeScreen = () => {
  const { data: recipes, loading, error } = useApi(getRecipes);
  console.log('data', recipes);
  return (
    <SafeAreaView>
      <Text>RecipeScreen</Text>
    </SafeAreaView>
  );
};

export default RecipeScreen;
