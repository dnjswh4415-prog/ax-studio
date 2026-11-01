import Component0001Login from "./screens/login";
import Component0002Signup from "./screens/signup";
import Component0003SignupAgreed from "./screens/signup_agreed";
import Component0004Goal from "./screens/goal";
import Component0005GoalSelected from "./screens/goal_selected";
import Component0006Channel from "./screens/channel";
import Component0007ChannelSelected from "./screens/channel_selected";
import Component0008Setup from "./screens/setup";
import Component0009BrandGoal from "./screens/brand_goal";
import Component0010StoreGoal from "./screens/store_goal";
import Component00Forgot from "./screens/forgot";
import Component00ResetSent from "./screens/reset_sent";
import Component00LoginError from "./screens/login_error";
import Component00SignupError from "./screens/signup_error";
import Component00LoginVisible from "./screens/login_visible";
export const screens = {
  login: Component0001Login,
  signup: Component0002Signup,
  signup_agreed: Component0003SignupAgreed,
  goal: Component0004Goal,
  goal_selected: Component0005GoalSelected,
  channel: Component0006Channel,
  channel_selected: Component0007ChannelSelected,
  setup: Component0008Setup,
  brand_goal: Component0009BrandGoal,
  store_goal: Component0010StoreGoal,
  forgot: Component00Forgot,
  reset_sent: Component00ResetSent,
  login_error: Component00LoginError,
  signup_error: Component00SignupError,
  login_visible: Component00LoginVisible
};
export type EntryScreen = keyof typeof screens;
