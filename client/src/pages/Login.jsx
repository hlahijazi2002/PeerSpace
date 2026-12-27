import { SignIn } from "@clerk/react";
import { assets } from "../assets/assets";

const Login = () => {
  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      <div className="flex flex-1 flex-col justify-between gap-4 md:gap-10 bg-indigo-900 text-white p-5 md:p-14 border-b-4 md:border-b-0 md:border-r-4 border-gold">
        <img
          src={assets.logo}
          alt="PeerSpace"
          className="h-14 self-start bg-white rounded-lg p-1.5"
        />
        <div className="max-w-lg">
          <h1 className="text-2xl md:text-5xl font-bold leading-tight mb-0 md:mb-4">
            Your university community in one place
          </h1>
          <p className="hidden md:block text-indigo-200 text-lg">
            Share course summaries, find classmates and build projects together.
          </p>
        </div>
        <span className="hidden md:block" />
      </div>
      <div className="flex flex-1 items-start md:items-center justify-center p-4 sm:p-10">
        <SignIn />
      </div>
    </div>
  );
};

export default Login;
