import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import RecipeScreen from './screen/RecipeScreen';
import AddScreen from './screen/AddScreen';
import { Book, Plus } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

const Tab = createBottomTabNavigator();

const ACTIVE_COLOR = '#000000';
const INACTIVE_COLOR = '#007AFF';

function MyTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Recipe"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: INACTIVE_COLOR,
        tabBarInactiveTintColor: ACTIVE_COLOR,
        tabBarLabelStyle: styles.tabBarItemText,
        tabBarStyle: {
          height: 70,
          paddingBottom: 0, 
        },
        tabBarButton: props => (
          <PlatformPressable {...props} style={[props.style, styles.tabButton]} />
        ),
      }}
    >
      <Tab.Screen
        name="Recipe"
        component={RecipeScreen}
        options={({ navigation }) => {
          const color = navigation.isFocused() ? INACTIVE_COLOR : ACTIVE_COLOR;
          return {
            tabBarLabel: 'Recettes',
            tabBarIcon: ({ size }) => <Book color={color} size={size} />,
          };
        }}
      />
      <Tab.Screen
        name="Add"
        component={AddScreen}
        options={({ navigation }) => {
          const color = navigation.isFocused() ? INACTIVE_COLOR : ACTIVE_COLOR;
          return {
            tabBarLabel: 'Ajouter',
            tabBarIcon: ({ size }) => <Plus color={color} size={size} />,
          };
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabButton: {
    justifyContent: 'center',
  },
  tabBarItemText: {
    fontWeight: '600',
  },
});

export default MyTabs;
