import { ShoppingBag, ShoppingCart } from "lucide-react";
import { startTransition } from "react";
import { Button } from "../ui/button";

interface CartButtonProps {
  cartCount: number;
  setIsCartOpen: (open: boolean) => void;
  mobile?: boolean;
  branded?: boolean;
}

const CartButton = ({ cartCount, setIsCartOpen, mobile = false, branded = false }: CartButtonProps) => {
  const handleClick = () => {
    if (cartCount === 0) {
      const element = document.getElementById('produkty');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      startTransition(() => {
        setIsCartOpen(true);
      });
    }
  };

  if (branded) {
    return (
      <Button
        data-testid="header-cart-btn"
        variant="ghost"
        size="icon"
        onClick={() => setIsCartOpen(true)}
        className="relative size-9 min-[380px]:size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
        aria-label={`Košík, ${cartCount} položek`}
        title="Košík"
      >
        <ShoppingBag className="size-5" />
        {cartCount > 0 && (
          <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">
            {cartCount}
          </span>
        )}
      </Button>
    );
  }

  if (mobile) {
    return (
      <Button
        data-testid="header-cart-btn"
        variant="ghost"
        size="icon"
        className="relative rounded-full flex-shrink-0 min-w-[40px] min-h-[40px]"
        onClick={handleClick}
        aria-label="Otevřít košík"
      >
        <ShoppingCart className="w-6 h-6" />
        {cartCount > 0 && (
          <span className="absolute top-0 right-0 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
            {cartCount}
          </span>
        )}
      </Button>
    );
  }

  return (
    <button
      data-testid="header-cart-btn"
      className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-2 border-primary bg-transparent text-primary hover:bg-primary hover:text-primary-foreground h-9 px-3 gap-2 relative rounded-full"
      onClick={handleClick}
    >
      <ShoppingCart className="w-4 h-4" />
      {cartCount === 0 ? "Nakoupit" : "Košík"}
      {cartCount > 0 && (
        <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center animate-in zoom-in">
          {cartCount}
        </span>
      )}
    </button>
  );
};

export default CartButton;
