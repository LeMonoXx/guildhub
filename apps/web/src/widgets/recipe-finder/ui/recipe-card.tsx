import type { RecipeResult } from "@guildhub/contracts";
import {
  CharacterLink,
  FullName,
  ItemIcon,
  itemQualityColorVar,
} from "../../../entities/character";
import { useLocale } from "../../../shared/i18n";
import { formatNumber, wowheadUrl } from "../../../shared/lib";
import { RecipeSourceBadge } from "./recipe-source-badge";

interface RecipeCardProps {
  readonly recipe: RecipeResult;
  readonly highlightStat?: string | undefined;
}

export function RecipeCard({ recipe, highlightStat }: RecipeCardProps) {
  const { t, locale } = useLocale();
  const item = recipe.craftedItem;
  const quality = item?.quality;
  return (
    <article
      className="recipe-card"
      style={
        quality
          ? { ["--item-quality" as string]: itemQualityColorVar(quality) }
          : undefined
      }
    >
      <header className="recipe-card-head">
        <ItemIcon
          iconUrl={item?.iconUrl ?? recipe.iconUrl}
          quality={quality}
          size="md"
        />
        <div>
          <h3>
            {item ? (
              <a
                href={wowheadUrl("item", item.id, locale)}
                target="_blank"
                rel="noreferrer"
                style={{ color: itemQualityColorVar(item.quality) }}
              >
                {recipe.name}
              </a>
            ) : (
              recipe.name
            )}
            {recipe.craftedQuantity > 1 && (
              <span className="recipe-quantity">
                {" "}
                ×{recipe.craftedQuantity}
              </span>
            )}
          </h3>
          <p className="recipe-meta">
            {[recipe.profession, recipe.category, item?.slot]
              .filter(Boolean)
              .join(" · ")}
            {item?.itemLevel !== undefined &&
              ` · ${t("recipes.itemLevel", { level: item.itemLevel })}`}
          </p>
        </div>
      </header>

      {item && (item.stats.length > 0 || item.effects.length > 0) && (
        <div className="recipe-effects">
          {item.stats.length > 0 && (
            <ul className="recipe-stats">
              {item.stats.map((stat) => (
                <li
                  key={stat.type}
                  className={
                    stat.type === highlightStat ? "is-highlight" : undefined
                  }
                >
                  {stat.type === "ARMOR"
                    ? `${formatNumber(stat.value, locale)} ${stat.name}`
                    : `+${formatNumber(stat.value, locale)} ${stat.name}`}
                </li>
              ))}
            </ul>
          )}
          {item.effects.map((effect) => (
            <p key={effect} className="recipe-effect">
              {effect}
            </p>
          ))}
        </div>
      )}

      {recipe.reagents.length > 0 && (
        <ul className="recipe-reagents" aria-label={t("recipes.reagents")}>
          {recipe.reagents.map((reagent) => (
            <li key={reagent.itemId}>
              <a
                href={wowheadUrl("item", reagent.itemId, locale)}
                target="_blank"
                rel="noreferrer"
              >
                <span className="recipe-reagent-count">
                  {reagent.quantity}×
                </span>{" "}
                {reagent.name}
              </a>
            </li>
          ))}
        </ul>
      )}

      <footer className="recipe-card-foot">
        <div className="recipe-crafters">
          <span className="recipe-label">{t("recipes.crafters")}</span>
          {recipe.crafters.length > 0 ? (
            <ul>
              {recipe.crafters.map((crafter) => (
                <li key={crafter.characterId}>
                  <CharacterLink slug={crafter.slug} classId={crafter.classId}>
                    <FullName name={crafter.name} surname={crafter.surname} />
                  </CharacterLink>
                  {crafter.skill !== undefined && (
                    <span className="recipe-crafter-skill">
                      {crafter.skill}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <span className="muted">{t("recipes.noCrafter")}</span>
          )}
        </div>
        <div className="recipe-origin">
          <span className="recipe-label">{t("recipes.source.label")}</span>
          <RecipeSourceBadge source={recipe.source} />
        </div>
      </footer>
    </article>
  );
}
