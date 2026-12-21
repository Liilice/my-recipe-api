import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import RecipeScreen from './screen/RecipeScreen';
import AddScreen from './screen/AddScreen';
import { Book, Plus } from 'lucide-react-native';
import FloatingTabBar from './components/FloatingTabBar';
import { TabParamList } from './navigation/types';

const Tab = createBottomTabNavigator<TabParamList>();

function MyTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Recipe"
      tabBar={props => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="Recipe"
        component={RecipeScreen}
        options={{
          tabBarLabel: 'Recettes',
          tabBarIcon: ({ color, size }) => <Book color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Add"
        component={AddScreen}
        options={{
          tabBarLabel: 'Ajouter',
          tabBarIcon: ({ color, size }) => <Plus color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default MyTabs;
