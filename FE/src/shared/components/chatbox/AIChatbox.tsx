import { useEffect, useRef, useState } from "react";
import { Bot, ChevronDown, Loader2, Send, Sparkles, X } from "lucide-react";
import { productApi } from "@/modules/product/api/product.api";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: ProductSuggestion[];
}

interface ProductSuggestion {
  id?: string;
  _id?: string;
  name?: string;
  slug?: string;
  price?: number | string;
  compareAtPrice?: number | string;
  flashSalePrice?: number | string;
  description?: string;
  category?: string;
  brand?: string;
  stock?: number | string;
  image?: string;
  images?: string[];
  rating?: number | string;
  reviewCount?: number | string;
  isFeatured?: boolean;
  isFlashSale?: boolean;
  flashSaleStartsAt?: string;
  flashSaleEndsAt?: string;
  active?: boolean;
}

const SYSTEM_PROMPT = `Bạn là trợ lý AI của cửa hàng LUXE - một cửa hàng thương mại điện tử cao cấp chuyên về thời trang, điện tử và phụ kiện.

Nhiệm vụ của bạn:
- Tư vấn sản phẩm, giúp khách hàng chọn sản phẩm phù hợp
- Giải đáp câu hỏi về chính sách đổi trả, vận chuyển, bảo hành
- Hỗ trợ khách hàng trong quá trình mua sắm
- Gợi ý mã giảm giá (có thể dùng: LUXE10, LUXE20, WELCOME)
- Trả lời ngắn gọn, thân thiện, chuyên nghiệp bằng tiếng Việt

Chính sách cửa hàng:
- Giao hàng miễn phí toàn quốc
- Đổi trả trong 30 ngày
- Bảo hành sản phẩm 12 tháng
- Hỗ trợ khách hàng 24/7`;

const buildFlashSaleSuggestions = (products: ProductSuggestion[]) =>
  products.slice(0, 4).map((product) => `Thông tin sản phẩm ${product.name}`);

const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const extractProductSearchKeyword = (content: string) => {
  const normalized = normalizeText(content);
  const triggerPatterns = [
    /thong tin(?: ve)?(?: cua)?(?: san pham)?\s*/i,
    /chi tiet(?: ve)?(?: cua)?(?: san pham)?\s*/i,
    /goi y(?: cho toi)?(?: cac)? san pham\s*/i,
    /tu van(?: cho toi)?(?: cac)? san pham\s*/i,
    /tim(?: cho toi)?(?: cac)? san pham\s*/i,
    /cho toi xem(?: cac)? san pham\s*/i,
    /san pham\s*/i,
  ];

  for (const pattern of triggerPatterns) {
    const match = normalized.match(pattern);
    if (match?.index !== undefined) {
      return content.slice(match.index + match[0].length).trim();
    }
  }

  return "";
};

const isActiveFlashSale = (product: ProductSuggestion) => {
  if (!product.isFlashSale) return false;

  const now = Date.now();
  const startsAt = product.flashSaleStartsAt ? new Date(product.flashSaleStartsAt).getTime() : null;
  const endsAt = product.flashSaleEndsAt ? new Date(product.flashSaleEndsAt).getTime() : null;

  return (!startsAt || startsAt <= now) && (!endsAt || endsAt > now);
};

const formatPrice = (value?: number | string) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return "Liên hệ";

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getProductsFromResponse = (data: unknown) => {
  const responseData = data as {
    items?: ProductSuggestion[];
    products?: ProductSuggestion[];
  } | ProductSuggestion[];

  if (Array.isArray(responseData)) return responseData;
  return responseData.items ?? responseData.products ?? [];
};

const getSearchableText = (product: ProductSuggestion) =>
  normalizeText(
    [
      product.name,
      product.brand,
      product.category,
      product.description,
      product.slug,
    ]
      .filter(Boolean)
      .join(" "),
  );

const filterProductsByKeyword = (products: ProductSuggestion[], keyword: string) => {
  const tokens = normalizeText(keyword)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return products;

  const exactTokenMatches = products.filter((product) => {
    const searchableText = getSearchableText(product);
    return tokens.every((token) => searchableText.includes(token));
  });

  if (exactTokenMatches.length > 0) return exactTokenMatches;

  return products
    .map((product) => {
      const searchableText = getSearchableText(product);
      const score = tokens.reduce(
        (total, token) => total + (searchableText.includes(token) ? 1 : 0),
        0,
      );

      return { product, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.product);
};

const loadProducts = async (search?: string) => {
  const response = await productApi.list({ limit: 100, search });
  return getProductsFromResponse(response.data).filter(
    (product) => product.active !== false && product.name,
  );
};

const getLocalProductReply = async (content: string) => {
  const normalized = normalizeText(content);
  const keyword = extractProductSearchKeyword(content);
  const wantsProductInfo =
    normalized.includes("thong tin") ||
    normalized.includes("chi tiet") ||
    normalized.includes("xem them");
  const wantsFlashSaleProducts =
    normalized.includes("flash sale") ||
    normalized.includes("flashsale") ||
    normalized.includes("giam gia soc");
  const isProductQuestion =
    normalized.includes("san pham") ||
    normalized.includes("mat hang") ||
    normalized.includes("hang nao") ||
    normalized.includes("goi y") ||
    normalized.includes("tu van") ||
    normalized.includes("nen mua") ||
    normalized.includes("mua gi");
  const wantsLovedProducts =
    normalized.includes("yeu thich") ||
    normalized.includes("duoc thich") ||
    normalized.includes("hot") ||
    normalized.includes("noi bat") ||
    normalized.includes("pho bien") ||
    normalized.includes("ban chay");
  const wantsHighReviewProducts =
    normalized.includes("review") ||
    normalized.includes("luot danh gia") ||
    normalized.includes("danh gia cao") ||
    normalized.includes("nhieu danh gia") ||
    normalized.includes("rating cao");

  if (!isProductQuestion && !wantsLovedProducts && !wantsHighReviewProducts && !wantsProductInfo && !wantsFlashSaleProducts) return null;

  const searchedProducts = await loadProducts(keyword || undefined);
  const products = keyword && searchedProducts.length === 0
    ? filterProductsByKeyword(await loadProducts(), keyword)
    : searchedProducts;

  const scopedProducts = wantsFlashSaleProducts
    ? products.filter(isActiveFlashSale)
    : products;

  if (keyword && scopedProducts.length === 0) {
    return {
      content: `Mình chưa tìm thấy sản phẩm phù hợp với từ khóa "${keyword}" trong danh sách sản phẩm đang hiển thị. Bạn thử kiểm tra sản phẩm đã active hoặc nhập tên khác nhé.`,
      products: [],
    };
  }

  if (wantsHighReviewProducts) {
    const topReviewed = [...scopedProducts]
      .sort((a, b) => {
        const reviewDiff = Number(b.reviewCount ?? 0) - Number(a.reviewCount ?? 0);
        if (reviewDiff !== 0) return reviewDiff;
        return Number(b.rating ?? 0) - Number(a.rating ?? 0);
      })
      .slice(0, 5);

    return {
      content: keyword
        ? `Các sản phẩm "${keyword}" có lượt review cao:`
        : "Top sản phẩm có lượt review cao:",
      products: topReviewed,
    };
  }

  const lovedProducts = [...scopedProducts]
    .sort((a, b) => {
      const featuredDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
      if (featuredDiff !== 0) return featuredDiff;
      const scoreA = Number(a.rating ?? 0) * 100 + Number(a.reviewCount ?? 0);
      const scoreB = Number(b.rating ?? 0) * 100 + Number(b.reviewCount ?? 0);
      return scoreB - scoreA;
    })
    .slice(0, 5);

  const title = keyword
    ? `Đây là thông tin sản phẩm phù hợp với "${keyword}":`
    : wantsFlashSaleProducts
      ? "Các sản phẩm đang flash sale:"
      : wantsLovedProducts
        ? "Các sản phẩm đang được yêu thích:"
        : "Mình gợi ý bạn tham khảo các sản phẩm nổi bật này:";

  return { content: title, products: lovedProducts };
};

export const AIChatbox = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Xin chào! Tôi là trợ lý AI của LUXE. Tôi có thể giúp bạn tư vấn sản phẩm, giải đáp thắc mắc và hỗ trợ mua sắm. Bạn cần hỗ trợ gì ạ?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [flashSaleProducts, setFlashSaleProducts] = useState<ProductSuggestion[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;

    const loadFlashSaleSuggestions = async () => {
      try {
        const products = (await loadProducts())
          .filter((product) => isActiveFlashSale(product));

        if (mounted) {
          setFlashSaleProducts(products);
          setSuggestions(buildFlashSaleSuggestions(products));
        }
      } catch {
        if (mounted) setSuggestions([]);
      }
    };

    void loadFlashSaleSuggestions();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (open) {
      setHasUnread(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const addAssistantMessage = (content: string, products?: ProductSuggestion[]) => {
    setMessages((prev) => [
      ...prev,
      {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content,
        products,
      },
    ]);
    setSuggestions(buildFlashSaleSuggestions(flashSaleProducts));
  };

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setSuggestions([]);

    try {
      const localReply = await getLocalProductReply(content);
      if (localReply) {
        addAssistantMessage(localReply.content, localReply.products);
        return;
      }

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: newMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await response.json();
      const reply = data?.content?.[0]?.text as string | undefined;

      addAssistantMessage(
        reply ?? "Xin lỗi, tôi gặp sự cố kỹ thuật. Vui lòng thử lại sau.",
      );
    } catch {
      addAssistantMessage("Xin lỗi, đã xảy ra lỗi kết nối. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <>
      {/* Float button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 flex size-14 items-center justify-center rounded-full bg-primary text-white shadow-xl shadow-primary/30 transition-all duration-300 hover:scale-110 hover:shadow-2xl active:scale-95"
        aria-label="Mở chat AI"
      >
        {open ? <ChevronDown className="size-6" /> : <Bot className="size-6" />}
        {!open && hasUnread && (
          <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
            1
          </span>
        )}
      </button>

      {/* Chat window */}
      <div
        className={`fixed bottom-24 right-6 z-50 flex w-[360px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-black/20 transition-all duration-300 ${
          open
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-4 scale-95 opacity-0"
        }`}
      >
        {/* Header */}
        <div className="flex items-center gap-3 bg-primary px-5 py-4">
          <div className="flex size-10 items-center justify-center rounded-full bg-white/20">
            <Sparkles className="size-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-white">LUXE AI Assistant</p>
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-400" />
              <p className="text-xs text-white/80">Đang trực tuyến</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-full p-1.5 text-white/70 transition hover:bg-white/20 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex h-[380px] flex-col gap-3 overflow-y-auto p-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="mr-2 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="size-4" />
                </div>
              )}
              <div
                className={`max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm bg-muted text-foreground"
                }`}
              >
                <p>{msg.content}</p>
                {msg.products && msg.products.length > 0 ? (
                  <div className="mt-3 space-y-2 whitespace-normal">
                    {msg.products.map((product) => {
                      const image = product.image ?? product.images?.[0] ?? "";
                      const price = product.flashSalePrice ?? product.price;
                      const rating = Number(product.rating ?? 0);
                      const reviewCount = Number(product.reviewCount ?? 0);

                      return (
                        <a
                          key={product.id ?? product._id ?? product.slug ?? product.name}
                          href={product.slug ? `/products/${product.slug}` : undefined}
                          className="flex gap-3 rounded-xl border border-border bg-background p-2 text-foreground transition hover:border-primary/50"
                        >
                          {image ? (
                            <img
                              src={image}
                              alt={product.name ?? "Sản phẩm"}
                              className="size-16 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="size-16 shrink-0 rounded-lg bg-muted" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 font-semibold leading-snug">{product.name}</p>
                            <p className="mt-1 text-xs font-bold text-primary">{formatPrice(price)}</p>
                            {product.compareAtPrice ? (
                              <p className="text-[11px] text-muted-foreground line-through">{formatPrice(product.compareAtPrice)}</p>
                            ) : null}
                            <p className="mt-1 text-xs text-muted-foreground">
                              {rating.toFixed(1)}/5 - {reviewCount.toLocaleString("vi-VN")} đánh giá
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {[product.brand, product.category].filter(Boolean).join(" - ")}
                              {product.stock !== undefined ? ` - Còn ${product.stock}` : ""}
                            </p>
                            {product.description ? (
                              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{product.description}</p>
                            ) : null}
                          </div>
                        </a>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start gap-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Bot className="size-4 text-primary" />
              </div>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-muted px-4 py-3">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-2 animate-bounce rounded-full bg-muted-foreground/40"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        {suggestions.length > 0 && !loading && (
          <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void sendMessage(s)}
                className="rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="flex items-center gap-2 border-t border-border p-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Nhập câu hỏi của bạn..."
            disabled={loading}
            className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => void sendMessage()}
            disabled={loading || !input.trim()}
            className="flex size-10 items-center justify-center rounded-xl bg-primary text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 active:scale-95"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </button>
        </div>
      </div>
    </>
  );
};







