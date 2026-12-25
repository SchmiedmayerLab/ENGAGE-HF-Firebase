//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { type SymptomScore } from "@schmiedmayerlab/engagehf-models";
import * as d3 from "d3";
import { JSDOM } from "jsdom";
import { type Localizer } from "../services/localization/localizer.js";
import { type healthSummaryLocalization } from "./generate+localizations.js";

interface SpeedometerMarker {
  percentage: number;
  color: string;
  isDashed: boolean;
}

interface SpeedometerMarker {
  percentage: number;
  color: string;
  isDashed: boolean;
}

export function generateSpeedometerSvg(
  scores: SymptomScore[],
  width: number,
  options: { localizer: Localizer<typeof healthSummaryLocalization> },
): string {
  const baselineScore = scores.at(scores.length - 1);
  const recentScore = scores.at(0);
  const previousScore = scores.at(1);
  const generator = new SpeedometerSvgGenerator(width, options);
  const markers: SpeedometerMarker[] = [];
  if (baselineScore) {
    markers.push({
      percentage: baselineScore.overallScore,
      color: generator.secondaryColor,
      isDashed: true,
    });
  }
  if (recentScore) {
    generator.addCurrentScoreLabel(recentScore.overallScore);
    markers.push({
      percentage: recentScore.overallScore,
      color: generator.primaryColor,
      isDashed: false,
    });
    if (previousScore) {
      generator.addTrendLabel(
        recentScore.overallScore - previousScore.overallScore,
      );
      markers.push({
        percentage: previousScore.overallScore,
        color: generator.secondaryColor,
        isDashed: false,
      });
    }
  }
  generator.addArc(markers);
  generator.addZeroLabel();
  generator.addLegend();
  return generator.finish();
}

/**
 * Formats a style attribute without the CSS serialization of jsdom, which puts the
 * reference in `url(#gradient)` in quotes. The SVG renderer ignores a quoted reference.
 */
function styleAttribute(properties: Record<string, string>): string {
  return Object.entries(properties)
    .map(([name, value]) => `${name}: ${value};`)
    .join(" ");
}

class SpeedometerSvgGenerator {
  primaryColor = "rgb(0,121,251)";
  secondaryColor = "rgb(145,145,145)";
  positiveColor = "rgb(0,127,63)";
  negativeColor = "rgb(255,0,31)";
  trendFontSize = 10;

  localizer: Localizer<typeof healthSummaryLocalization>;

  dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
  body = d3.select(this.dom.window.document).select("body");
  svg: d3.Selection<SVGGElement, unknown, null, undefined>;
  defs: d3.Selection<SVGDefsElement, unknown, null, undefined>;

  margins: { top: number; right: number; bottom: number; left: number };
  size: { width: number; height: number };
  innerSize: { width: number; height: number };
  legendHeight = 20;
  arcWidth: number;
  innerArcRadius: number;
  outerArcRadius: number;
  markerLineWidth: number;

  constructor(
    width: number,
    options: { localizer: Localizer<typeof healthSummaryLocalization> },
  ) {
    this.localizer = options.localizer;

    this.margins = {
      top: width * 0.025,
      right: width * 0.1,
      bottom: width * 0.05,
      left: width * 0.1,
    };
    const innerWidth = width - this.margins.left - this.margins.right;
    this.innerSize = {
      width: innerWidth,
      height: innerWidth / 2,
    };
    this.size = {
      width,
      height:
        this.margins.top +
        this.innerSize.height +
        this.legendHeight +
        this.margins.bottom,
    };
    this.arcWidth = width * 0.05;
    this.markerLineWidth = this.arcWidth / 3.5;
    this.outerArcRadius = Math.min(
      this.innerSize.width / 2,
      this.innerSize.height,
    );
    this.innerArcRadius = this.outerArcRadius - this.arcWidth;
    this.svg = this.body
      .append("svg")
      .attr("width", this.size.width)
      .attr("height", this.size.height)
      .attr("xmlns", "http://www.w3.org/2000/svg")
      .append("g");
    this.defs = this.svg.append("defs");
  }

  addArc(markers: SpeedometerMarker[]) {
    const gradientId = "gradient";
    const gradient = this.defs.append("linearGradient").attr("id", gradientId);
    gradient
      .append("stop")
      .attr("offset", "0%")
      .attr("stop-color", "rgb(255,0,31)");
    gradient
      .append("stop")
      .attr("offset", "50%")
      .attr("stop-color", "rgb(255,191,47)");
    gradient
      .append("stop")
      .attr("offset", "100%")
      .attr("stop-color", "rgb(0,127,63)");

    this.svg
      .append("path")
      .attr(
        "transform",
        `translate(${this.margins.left + this.innerSize.width / 2}, ${this.margins.top + this.innerSize.height})`,
      )
      .attr("style", styleAttribute({ fill: `url(#${gradientId})` }))
      .attr(
        "d",
        d3.arc()({
          innerRadius: this.innerArcRadius,
          outerRadius: this.outerArcRadius,
          startAngle: -Math.PI / 2,
          endAngle: Math.PI / 2,
        }),
      );

    const arcWidth = this.arcWidth;
    const middleArcRadius = this.innerArcRadius + arcWidth / 2;
    const arcCenter = {
      x: this.margins.left + this.innerSize.width / 2,
      y: this.margins.top + this.innerSize.height,
    };
    for (const marker of markers) {
      const path = `M ${arcCenter.x - arcWidth} ${arcCenter.y} L ${arcCenter.x + arcWidth} ${arcCenter.y}`;
      const rotation = (marker.percentage / 100) * 180 - 180;
      const translationX =
        middleArcRadius * Math.cos((rotation * Math.PI) / 180);
      const translationY =
        middleArcRadius * Math.sin((rotation * Math.PI) / 180);
      const transform = `translate(${translationX},${translationY}) rotate(${rotation},${arcCenter.x},${arcCenter.y})`;
      this.svg
        .append("path")
        .attr("d", path)
        .attr(
          "stroke-dasharray",
          marker.isDashed ?
            `${this.markerLineWidth},${this.markerLineWidth}`
          : "none",
        )
        .attr("stroke-width", this.markerLineWidth)
        .attr("stroke", marker.color)
        .attr("fill", "none")
        .attr("transform", transform);
    }
  }

  addCurrentScoreLabel(score: number) {
    const scoreText = this.svg
      .append("text")
      .attr("x", this.margins.left + this.innerSize.width / 2)
      .attr(
        "y",
        this.margins.top + this.innerSize.height - this.trendFontSize - 24,
      )
      .attr(
        "style",
        styleAttribute({
          "text-anchor": "middle",
          "font-size": "36pt",
          "font-weight": "bold",
          fill: this.primaryColor,
        }),
      )
      .text(score.toFixed(0));

    scoreText.append("tspan").style("font-size", "18pt").text("  %");
  }

  addTrendLabel(trend: number) {
    const trendText = this.svg
      .append("text")
      .attr("x", this.margins.left + this.innerSize.width / 2)
      .attr("y", this.margins.top + this.innerSize.height - 4)
      .style("text-anchor", "middle")
      .style("font-size", `${this.trendFontSize}pt`);
    trendText
      .append("tspan")
      .attr(
        "style",
        styleAttribute({
          fill: trend >= 0 ? this.positiveColor : this.negativeColor,
        }),
      )
      .text((trend >= 0 ? "+" : "-") + Math.abs(trend).toFixed(0) + "%");
    trendText
      .append("tspan")
      .text(" " + this.localizer.text("symptomScoresSpeedometerTrendSuffix"));
  }

  addZeroLabel() {
    this.svg
      .append("text")
      .attr("x", this.margins.left + this.arcWidth + 4)
      .attr("y", this.margins.top + this.innerSize.height - 4)
      .attr(
        "style",
        styleAttribute({
          "text-anchor": "start",
          "font-size": "8pt",
          "font-weight": "bold",
          fill: this.secondaryColor,
        }),
      )
      .text("0%");
  }

  addLegend() {
    this.addLegendItem(
      0,
      3,
      this.localizer.text("symptomScoresSpeedometerLegendBaseline"),
      this.secondaryColor,
      true,
    );
    this.addLegendItem(
      1,
      3,
      this.localizer.text("symptomScoresSpeedometerLegendPrevious"),
      this.secondaryColor,
    );
    this.addLegendItem(
      2,
      3,
      this.localizer.text("symptomScoresSpeedometerLegendCurrent"),
      this.primaryColor,
    );
  }

  private addLegendItem(
    index: number,
    count: number,
    title: string,
    color: string,
    isDashed = false,
  ) {
    const legendFontSize = 8;
    const legendMargin = this.legendHeight - legendFontSize;
    const legendBaselineY =
      this.margins.top + this.innerSize.height + legendFontSize + legendMargin;
    const legendLineLength = this.arcWidth * 1.5;
    const legendLinePadding = this.markerLineWidth;
    const legendLinesY = legendBaselineY - legendFontSize / 2;
    const itemWidth = this.innerSize.width / count;

    const lineStartX = this.margins.left + itemWidth * index;
    const lineEndX = lineStartX + legendLineLength;
    const textStartX = lineEndX + legendLinePadding;
    this.svg
      .append("text")
      .attr("x", textStartX)
      .attr("y", legendBaselineY)
      .style("text-anchor", "start")
      .style("font-size", `${legendFontSize}pt`)
      .text(title);

    const currentPath = `M ${lineStartX} ${legendLinesY} L ${lineEndX} ${legendLinesY}`;
    this.svg
      .append("path")
      .attr("d", currentPath)
      .attr(
        "stroke-dasharray",
        isDashed ? `${this.markerLineWidth},${this.markerLineWidth}` : "none",
      )
      .attr("stroke-width", this.markerLineWidth)
      .attr("stroke", color)
      .attr("fill", "none");
  }

  finish(): string {
    return this.body.html();
  }
}
