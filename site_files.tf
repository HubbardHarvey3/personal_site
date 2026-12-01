locals {
  site_dir = "${path.module}/bucket"

  # Everything under bucket/ except design docs / editor junk
  site_files = toset([
    for f in fileset(local.site_dir, "**") : f
    if !can(regex("(\\.pdf$|\\.DS_Store$|~$)", f))
  ])

  mime_types = {
    html  = "text/html; charset=utf-8"
    css   = "text/css; charset=utf-8"
    js    = "application/javascript; charset=utf-8"
    json  = "application/json"
    svg   = "image/svg+xml"
    png   = "image/png"
    jpg   = "image/jpeg"
    jpeg  = "image/jpeg"
    gif   = "image/gif"
    webp  = "image/webp"
    ico   = "image/x-icon"
    ttf   = "font/ttf"
    woff  = "font/woff"
    woff2 = "font/woff2"
    txt   = "text/plain; charset=utf-8"
  }

  # Hash of all site content; changes trigger a CloudFront invalidation
  site_hash = sha1(join("", [for f in local.site_files : filemd5("${local.site_dir}/${f}")]))
}

resource "aws_s3_object" "site" {
  for_each = local.site_files

  bucket = aws_s3_bucket.hcubedcoder.id
  key    = each.value
  source = "${local.site_dir}/${each.value}"
  etag   = filemd5("${local.site_dir}/${each.value}")

  content_type = lookup(
    local.mime_types,
    lower(element(split(".", each.value), length(split(".", each.value)) - 1)),
    "application/octet-stream"
  )

  # HTML revalidates often; assets can cache longer
  cache_control = endswith(each.value, ".html") ? "public, max-age=300" : "public, max-age=86400"

  tags = local.default_tags
}

# Invalidate CloudFront whenever any site file changes (needs AWS CLI locally)
resource "terraform_data" "invalidate_cdn" {
  triggers_replace = [local.site_hash]

  provisioner "local-exec" {
    command = "aws cloudfront create-invalidation --distribution-id ${aws_cloudfront_distribution.s3_distribution.id} --paths '/*'"
  }

  depends_on = [aws_s3_object.site]
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.s3_distribution.id
}

output "site_url" {
  value = "https://${tolist(aws_cloudfront_distribution.s3_distribution.aliases)[0]}"
}
