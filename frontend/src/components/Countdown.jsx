// Live countdown timer. It updates every second.
import { useEffect, useState } from "react";
import { getTimeLeft } from "../services/helpers";

function twoDigits(number) {
  return String(number).padStart(2, "0");
}

function Countdown({ targetDate }) {
  const [timeLeft, setTimeLeft] = useState(getTimeLeft(targetDate));

  useEffect(
    function () {
      const timer = setInterval(function () {
        setTimeLeft(getTimeLeft(targetDate));
      }, 1000);

      // Stop the timer when the component is removed from the page
      return function () {
        clearInterval(timer);
      };
    },
    [targetDate]
  );

  if (!timeLeft) {
    return <span className="font-semibold text-red-600">Time is over</span>;
  }

  return (
    <span className="font-mono font-semibold tabular-nums">
      {timeLeft.days}d {twoDigits(timeLeft.hours)}h {twoDigits(timeLeft.minutes)}m {twoDigits(timeLeft.seconds)}s
    </span>
  );
}

export default Countdown;
