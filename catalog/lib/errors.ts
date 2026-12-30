const ERROR_TEXT: Record<string, string> = {
  invalid_query: "查询参数不合法",
  unknown_category: "分类不存在",
  network_error: "网络错误",
  internal_error: "服务暂时不可用",
  invalid_product_id: "商品 ID 必须是正整数",
  product_not_found: "商品不存在",
};

export function errorText(code: string): string {
  return ERROR_TEXT[code] ?? "加载失败";
}
