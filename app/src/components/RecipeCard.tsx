import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Recipe } from '../api/types';
import { COLORS } from '../constant/colors';
import { TEXT_STYLES } from '../constant/fonts';

type Props = {
  recipe: Recipe;
};

const RecipeCard = ({ recipe }: Props) => {
  return (
    <TouchableOpacity style={styles.card} onPress={()=> console.log("ptrssed")}>
      {recipe.thumbnail_url && (
        <Image
          source={{ uri: recipe.thumbnail_url }}
          alt={recipe.title}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={styles.gradient} />
      <Text style={styles.title} numberOfLines={3}>
        {recipe.title}
      </Text>
    </TouchableOpacity>
  );
};

export default RecipeCard;

const styles = StyleSheet.create({
  card: {
    aspectRatio: 4 / 5,
    borderRadius: 24,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 14,
    backgroundColor: COLORS.encre,

  },
  gradient: {
    ...StyleSheet.absoluteFill,
    backgroundImage:
      'linear-gradient(to bottom, rgba(58, 33, 23, 0) 45%, rgba(58, 33, 23, 0.85) 100%)',
  },
  title: {
    ...TEXT_STYLES.titreCarte,
    color: '#FFFFFF',
  },
});
